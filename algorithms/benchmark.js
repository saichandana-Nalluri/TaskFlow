/**
 * Benchmarking Utility for TaskFlow (RescueFlow)
 *
 * Generates reproducible synthetic DAGs (guaranteed cycle-free by only adding edges i -> j where i < j)
 * and measures execution time (in milliseconds) for each core algorithm.
 *
 * Run directly:
 *   node algorithms/benchmark.js
 */

const { buildGraph } = require('./graphBuilder');
const { topologicalSort } = require('./topologicalSort');
const { scheduleByPriority } = require('./priorityScheduler');
const { calculateCriticalPath } = require('./criticalPath');
const { analyzeDelay } = require('./delayAnalysis');

/**
 * Simple deterministic PRNG (Mulberry32) for reproducible benchmarks.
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
 * Generates a synthetic, cycle-free list of tasks.
 *
 * @param {number} taskCount
 * @param {number} [avgDepsPerTask=3]
 * @param {number} [seed=42]
 * @returns {Array<Object>}
 */
function generateRandomDag(taskCount, avgDepsPerTask = 3, seed = 42) {
  const rand = createRng(seed);
  const tasks = [];

  for (let i = 0; i < taskCount; i += 1) {
    const id = `T${i + 1}`;
    const duration = 1 + Math.floor(rand() * 10);
    const priority = 1 + Math.floor(rand() * 3);
    const dependencies = [];

    if (i > 0) {
      const maxDeps = Math.min(i, Math.max(1, Math.floor(rand() * (avgDepsPerTask * 2))));
      const chosen = new Set();
      let attempts = 0;

      while (chosen.size < maxDeps && attempts < maxDeps * 3) {
        const depIndex = Math.floor(rand() * i);
        chosen.add(depIndex);
        attempts += 1;
      }

      for (const depIndex of chosen) {
        dependencies.push(`T${depIndex + 1}`);
      }
    }

    tasks.push({
      id,
      taskName: `Relief Task ${i + 1}`,
      duration,
      priority,
      status: 'Pending',
      dependencies,
    });
  }

  return tasks;
}

/**
 * Measures execution time of a synchronous function in milliseconds.
 */
function measureMs(fn) {
  const start = process.hrtime.bigint();
  const result = fn();
  const end = process.hrtime.bigint();
  const ms = Number(end - start) / 1e6;
  return { ms: Math.round(ms * 1000) / 1000, result };
}

/**
 * Runs benchmarks across the specified task counts.
 *
 * @param {number[]} [sizes=[50, 200, 500, 1000, 2500]]
 * @param {{ avgDepsPerTask?: number, seed?: number }} [options]
 * @returns {Array<Object>}
 */
function runBenchmarks(sizes = [50, 200, 500, 1000, 2500], options = {}) {
  const avgDepsPerTask = options.avgDepsPerTask || 3;
  const seed = options.seed || 42;
  const rows = [];

  // Warm up V8 JIT so the first row is not skewed by one-time startup cost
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
    const edgeCount = graph.edges.length;

    const topo = measureMs(() => topologicalSort(graph));
    const prio = measureMs(() => scheduleByPriority(graph));
    const cpm = measureMs(() => calculateCriticalPath(graph));
    const delayTarget = tasks[Math.floor(size / 2)].id;
    const delay = measureMs(() => analyzeDelay(tasks, delayTarget, 2));

    rows.push({
      tasks: size,
      edges: edgeCount,
      buildGraphMs: build.ms,
      topologicalSortMs: topo.ms,
      priorityScheduleMs: prio.ms,
      criticalPathMs: cpm.ms,
      delayAnalysisMs: delay.ms,
      projectDuration: cpm.result.projectDuration,
    });
  }

  return rows;
}

if (require.main === module) {
  const results = runBenchmarks();
  console.log('\nTaskFlow Algorithm Benchmarks (ms)\n');
  console.table(results);
}

module.exports = {
  generateRandomDag,
  measureMs,
  runBenchmarks,
};
