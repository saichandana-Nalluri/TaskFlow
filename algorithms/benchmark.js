
/**
 * TaskFlow (RescueFlow) Benchmarking Utility
 *
 * Compares optimized algorithms across different DAG patterns
 * and dataset sizes.
 */

const { buildGraph } = require('./graphBuilder');
const { topologicalSort } = require('./topologicalSort');
const { scheduleByPriority } = require('./priorityScheduler');
const { calculateCriticalPath } = require('./criticalPath');
const { analyzeDelay } = require('./delayAnalysis');

/**
 * Deterministic random number generator (Mulberry32).
 */
function createRng(seed = 42) {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a reproducible random DAG.
 */
function generateRandomDag(taskCount, avgDepsPerTask = 3, seed = 42) {
  const rand = createRng(seed);
  const tasks = [];

  for (let i = 0; i < taskCount; i++) {
    const dependencies = [];

    if (i > 0) {
      const maxDeps = Math.min(
        i,
        Math.max(1, Math.floor(rand() * (avgDepsPerTask * 2)))
      );

      const chosen = new Set();
      let attempts = 0;

      while (chosen.size < maxDeps && attempts < maxDeps * 3) {
        chosen.add(Math.floor(rand() * i));
        attempts++;
      }

      for (const index of chosen) {
        dependencies.push(`T${index + 1}`);
      }
    }

    tasks.push({
      id: `T${i + 1}`,
      taskName: `Relief Task ${i + 1}`,
      duration: 1 + Math.floor(rand() * 10),
      priority: 1 + Math.floor(rand() * 3),
      status: 'Pending',
      dependencies,
    });
  }

  return tasks;
}

/**
 * Generate a chain DAG.
 * Each task depends on the previous task.
 */
function generateChainDag(taskCount) {
  const tasks = [];

  for (let i = 0; i < taskCount; i++) {
    tasks.push({
      id: `T${i + 1}`,
      taskName: `Chain Task ${i + 1}`,
      duration: 2,
      priority: 1,
      status: 'Pending',
      dependencies: i === 0 ? [] : [`T${i}`],
    });
  }

  return tasks;
}

/**
 * Generate a wide DAG.
 * All tasks are independent.
 */
function generateWideDag(taskCount) {
  return Array.from({ length: taskCount }, (_, i) => ({
    id: `T${i + 1}`,
    taskName: `Wide Task ${i + 1}`,
    duration: 2,
    priority: 1,
    status: 'Pending',
    dependencies: [],
  }));
}

/**
 * Generate a dense DAG.
 * Each task depends on up to 10 previous tasks.
 */
function generateDenseDag(taskCount) {
  const tasks = [];

  for (let i = 0; i < taskCount; i++) {
    const dependencies = [];

    for (let j = Math.max(0, i - 10); j < i; j++) {
      dependencies.push(`T${j + 1}`);
    }

    tasks.push({
      id: `T${i + 1}`,
      taskName: `Dense Task ${i + 1}`,
      duration: 2,
      priority: 1,
      status: 'Pending',
      dependencies,
    });
  }

  return tasks;
}

/**
 * Measure synchronous execution time in milliseconds.
 */
function measureMs(fn) {
  const start = process.hrtime.bigint();
  const result = fn();
  const end = process.hrtime.bigint();

  const ms = Number(end - start) / 1e6;

  return {
    ms: Math.round(ms * 1000) / 1000,
    result,
  };
}

/**
 * Benchmark algorithms across random DAG sizes.
 */
function runBenchmarks(
  sizes = [50, 200, 500, 1000, 2500],
  options = {}
) {
  const avgDepsPerTask = options.avgDepsPerTask || 3;
  const seed = options.seed || 42;
  const rows = [];

  const warmupTasks = generateRandomDag(20, 2, seed);
  const warmupGraph = buildGraph(warmupTasks);

  topologicalSort(warmupGraph);
  scheduleByPriority(warmupGraph);
  calculateCriticalPath(warmupGraph);
  analyzeDelay(warmupTasks, warmupTasks[10].id, 1);

  for (const size of sizes) {
    const tasks = generateRandomDag(size, avgDepsPerTask, seed);

    const build = measureMs(() => buildGraph(tasks));
    const graph = build.result;

    const topo = measureMs(() => topologicalSort(graph));
    const priority = measureMs(() => scheduleByPriority(graph));
    const cpm = measureMs(() => calculateCriticalPath(graph));

    const delayTarget = tasks[Math.floor(size / 2)].id;
    const delay = measureMs(() => analyzeDelay(tasks, delayTarget, 2));

    rows.push({
      tasks: size,
      edges: graph.edges.length,
      buildGraphMs: build.ms,
      topologicalSortMs: topo.ms,
      priorityScheduleMs: priority.ms,
      criticalPathMs: cpm.ms,
      delayAnalysisMs: delay.ms,
      projectDuration: cpm.result.projectDuration,
    });
  }

  return rows;
}

/**
 * Benchmark different DAG patterns.
 */
function runPatternBenchmarks(size = 5000) {
  const patterns = [
    { name: 'Chain', generator: generateChainDag },
    { name: 'Wide', generator: generateWideDag },
    { name: 'Dense', generator: generateDenseDag },
  ];

  const results = [];

  for (const pattern of patterns) {
    const tasks = pattern.generator(size);

    const build = measureMs(() => buildGraph(tasks));
    const graph = build.result;

    const topo = measureMs(() => topologicalSort(graph));
    const priority = measureMs(() => scheduleByPriority(graph));
    const cpm = measureMs(() => calculateCriticalPath(graph));

    results.push({
      pattern: pattern.name,
      tasks: size,
      edges: graph.edges.length,
      buildGraphMs: build.ms,
      topologicalSortMs: topo.ms,
      priorityScheduleMs: priority.ms,
      criticalPathMs: cpm.ms,
      projectDuration: cpm.result.projectDuration,
    });
  }

  return results;
}

/**
 * Large-scale benchmark for optimized algorithms.
 */
function runLargeScaleBenchmarks(
  sizes = [1000, 5000, 10000, 50000, 100000],
  options = {}
) {
  const avgDepsPerTask = options.avgDepsPerTask || 3;
  const seed = options.seed || 42;
  const rows = [];

  for (const size of sizes) {
    console.log(`Generating DAG with ${size} tasks...`);

    const tasks = generateRandomDag(size, avgDepsPerTask, seed);

    let peakMemory = process.memoryUsage().heapUsed;

    const sampleMemory = () => {
      const currentMemory = process.memoryUsage().heapUsed;
      peakMemory = Math.max(peakMemory, currentMemory);
    };

    const build = measureMs(() => buildGraph(tasks));
    sampleMemory();

    const graph = build.result;

    const topo = measureMs(() => topologicalSort(graph));
    sampleMemory();

    const priority = measureMs(() => scheduleByPriority(graph));
    sampleMemory();

    const cpm = measureMs(() => calculateCriticalPath(graph));
    sampleMemory();

    rows.push({
      tasks: size,
      edges: graph.edges.length,
      buildGraphMs: build.ms,
      topologicalSortMs: topo.ms,
      priorityScheduleMs: priority.ms,
      criticalPathMs: cpm.ms,
      projectDuration: cpm.result.projectDuration,
      peakMemoryMB: Number(
        (peakMemory / 1024 / 1024).toFixed(2)
      ),
    });
  }

  return rows;
}

/**
 * Run all benchmarks when this file is executed directly.
 */
if (require.main === module) {
  console.log('\n1. TaskFlow Random DAG Benchmarks (ms)\n');
  console.table(runBenchmarks());

  console.log('\n2. TaskFlow DAG Pattern Benchmarks (ms)\n');
  console.table(runPatternBenchmarks());

  console.log('\n3. TaskFlow Large-Scale Benchmarks (ms)\n');
  console.table(runLargeScaleBenchmarks());
}

module.exports = {
  generateRandomDag,
  generateChainDag,
  generateWideDag,
  generateDenseDag,
  measureMs,
  runBenchmarks,
  runPatternBenchmarks,
  runLargeScaleBenchmarks,
};

