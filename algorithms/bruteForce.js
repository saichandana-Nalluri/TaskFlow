
const { buildGraph } = require('./graphBuilder');
const { topologicalSort } = require('./topologicalSort');
const { compareTasks, scheduleByPriority } = require('./priorityScheduler');
const { calculateCriticalPath } = require('./criticalPath');
const { generateRandomDag, measureMs } = require('./benchmark');

function bruteForceTopologicalSort(tasks) {
  const graph = buildGraph(tasks);
  let checks = 0;

  if (!graph.valid) {
    return { valid: false, hasCycle: false, order: [], checks };
  }

  const allTasks = Array.from(graph.taskMap.values());
  const placed = new Set();
  const order = [];

  while (order.length < allTasks.length) {
    let foundNext = false;

    for (const task of allTasks) {
      if (placed.has(task.id)) continue;

      let allDepsPlaced = true;

      for (const depId of task.dependencies) {
        checks++;
        if (!placed.has(depId)) {
          allDepsPlaced = false;
          break;
        }
      }

      if (allDepsPlaced) {
        placed.add(task.id);
        order.push(task.id);
        foundNext = true;
      }
    }

    if (!foundNext) {
      return { valid: false, hasCycle: true, order: [], checks };
    }
  }

  return { valid: true, hasCycle: false, order, checks };
}

function bruteForceCycleDetection(tasks) {
  const graph = buildGraph(tasks);
  let edgeChecks = 0;

  if (!graph.valid) {
    return { valid: false, hasCycle: false, cycle: [], edgeChecks };
  }

  const { adjList } = graph;

  for (const startNode of adjList.keys()) {
    const visited = new Set([startNode]);
    const path = [startNode];

    function dfs(node) {
      const neighbors = adjList.get(node) || [];

      for (const next of neighbors) {
        edgeChecks++;

        if (next === startNode) return [...path, startNode];

        if (!visited.has(next)) {
          visited.add(next);
          path.push(next);

          const found = dfs(next);
          if (found) return found;

          path.pop();
        }
      }

      return null;
    }

    const cycle = dfs(startNode);

    if (cycle) {
      return { valid: false, hasCycle: true, cycle, edgeChecks };
    }
  }

  return { valid: true, hasCycle: false, cycle: [], edgeChecks };
}

function bruteForcePrioritySchedule(tasks) {
  const graph = buildGraph(tasks);
  let checks = 0;

  if (!graph.valid) {
    return { valid: false, hasCycle: false, executionOrder: [], checks };
  }

  const allTasks = Array.from(graph.taskMap.values());
  const scheduled = new Set();
  const executionOrder = [];

  while (executionOrder.length < allTasks.length) {
    const ready = [];

    for (const task of allTasks) {
      if (scheduled.has(task.id)) continue;

      let allDepsDone = true;

      for (const depId of task.dependencies) {
        checks++;

        if (!scheduled.has(depId)) {
          allDepsDone = false;
          break;
        }
      }

      if (allDepsDone) ready.push(task);
    }

    if (ready.length === 0) {
      return { valid: false, hasCycle: true, executionOrder: [], checks };
    }

    ready.sort(compareTasks);
    const chosen = ready[0];

    scheduled.add(chosen.id);
    executionOrder.push(chosen.id);
  }

  return { valid: true, hasCycle: false, executionOrder, checks };
}

function bruteForceCriticalPath(tasks, options = {}) {
  const maxPaths = options.maxPaths || 2000000;
  const graph = buildGraph(tasks);
  let edgeChecks = 0;

  if (!graph.valid) {
    return {
      valid: false, hasCycle: false, projectDuration: 0,
      criticalPath: [], pathsExplored: 0, edgeChecks
    };
  }

  const cycleCheck = topologicalSort(graph);

  if (!cycleCheck.valid) {
    return {
      valid: false, hasCycle: true, projectDuration: 0,
      criticalPath: [], pathsExplored: 0, edgeChecks
    };
  }

  const { taskMap, adjList, inDegree } = graph;

  if (taskMap.size === 0) {
    return {
      valid: true, hasCycle: false, projectDuration: 0,
      criticalPath: [], pathsExplored: 0, edgeChecks
    };
  }

  let bestDuration = -1;
  let bestPath = [];
  let pathsExplored = 0;
  let truncated = false;

  function dfs(nodeId, currentDuration, currentPath) {
    if (truncated) return;

    const totalDuration = currentDuration + taskMap.get(nodeId).duration;
    const neighbors = adjList.get(nodeId) || [];

    if (neighbors.length === 0) {
      pathsExplored++;

      if (totalDuration > bestDuration) {
        bestDuration = totalDuration;
        bestPath = [...currentPath];
      }

      if (pathsExplored >= maxPaths) truncated = true;
      return;
    }

    for (const nextId of neighbors) {
      edgeChecks++;
      currentPath.push(nextId);
      dfs(nextId, totalDuration, currentPath);
      currentPath.pop();
    }
  }

  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) dfs(id, 0, [id]);
  }

  return {
    valid: true,
    hasCycle: false,
    projectDuration: bestDuration,
    criticalPath: bestPath,
    pathsExplored,
    edgeChecks,
    truncated,
  };
}

function generateDiamondChain(layers) {
  const tasks = [];
  let prevLayer = ['START'];

  tasks.push({
    id: 'START', taskName: 'Start',
    duration: 1, priority: 1, dependencies: []
  });

  for (let l = 1; l <= layers; l++) {
    const a = `L${l}A`;
    const b = `L${l}B`;

    tasks.push({
      id: a, taskName: `Layer ${l} A`,
      duration: l % 2 === 0 ? 3 : 2,
      priority: 1, dependencies: [...prevLayer]
    });

    tasks.push({
      id: b, taskName: `Layer ${l} B`,
      duration: l % 2 === 0 ? 2 : 4,
      priority: 2, dependencies: [...prevLayer]
    });

    prevLayer = [a, b];
  }

  tasks.push({
    id: 'END', taskName: 'End',
    duration: 1, priority: 1, dependencies: [...prevLayer]
  });

  return tasks;
}

function generateCyclicTasks(taskCount) {
  const tasks = generateRandomDag(taskCount, 2, 42);

  if (taskCount >= 2) {
    tasks[0].dependencies.push(tasks[taskCount - 1].id);
    tasks[taskCount - 1].dependencies.push(tasks[0].id);
  }

  return tasks;
}

function compareNaiveVsOptimal() {
  const dagSizes = [50, 200, 500, 1000];
  const orderingResults = [];

  for (const size of dagSizes) {
    const tasks = generateRandomDag(size, 3, 42);

    const naiveTopo = measureMs(() => bruteForceTopologicalSort(tasks));
    const optTopo = measureMs(() => topologicalSort(tasks));

    const naivePrio = measureMs(() => bruteForcePrioritySchedule(tasks));
    const optPrio = measureMs(() => scheduleByPriority(tasks));

    const naiveCycle = measureMs(() => bruteForceCycleDetection(tasks));
    const optCycle = measureMs(() => topologicalSort(tasks));

    orderingResults.push({
      tasks: size,
      naiveTopoMs: naiveTopo.ms,
      naiveTopoChecks: naiveTopo.result.checks,
      optimalTopoMs: optTopo.ms,
      naiveCycleMs: naiveCycle.ms,
      naiveCycleEdgeChecks: naiveCycle.result.edgeChecks,
      optimalCycleMs: optCycle.ms,
      naivePrioMs: naivePrio.ms,
      naivePrioChecks: naivePrio.result.checks,
      optimalPrioMs: optPrio.ms,
      prioExactMatch:
        JSON.stringify(naivePrio.result.executionOrder) ===
        JSON.stringify(optPrio.result.executionOrder),
    });
  }

  const cyclicResults = [];

  for (const size of [50, 200, 500]) {
    const tasks = generateCyclicTasks(size);

    const naive = measureMs(() => bruteForceCycleDetection(tasks));
    const optimal = measureMs(() => topologicalSort(tasks));

    cyclicResults.push({
      tasks: size,
      naiveCycleMs: naive.ms,
      naiveEdgeChecks: naive.result.edgeChecks,
      optimalCycleMs: optimal.ms,
      bothDetected: naive.result.hasCycle && optimal.result.hasCycle,
    });
  }

  const cpmResults = [];

  for (const layers of [4, 8, 12, 16]) {
    const tasks = generateDiamondChain(layers);

    const naive = measureMs(() => bruteForceCriticalPath(tasks));
    const optimal = measureMs(() => calculateCriticalPath(tasks));

    cpmResults.push({
      layers,
      tasks: tasks.length,
      pathsExplored: naive.result.pathsExplored,
      naiveEdgeChecks: naive.result.edgeChecks,
      naiveCpmMs: naive.ms,
      optimalDpCpmMs: optimal.ms,
      durationMatch:
        naive.result.projectDuration === optimal.result.projectDuration,
    });
  }

  return { orderingResults, cyclicResults, cpmResults };
}

if (require.main === module) {
  const { orderingResults, cyclicResults, cpmResults } =
    compareNaiveVsOptimal();

  console.log('\n1. DAG Algorithm Comparison\n');
  console.table(orderingResults);

  console.log('\n2. Cycle Detection on Cyclic Datasets\n');
  console.table(cyclicResults);

  console.log('\n3. Critical Path Comparison\n');
  console.table(cpmResults);
}

module.exports = {
  bruteForceTopologicalSort,
  bruteForceCycleDetection,
  bruteForcePrioritySchedule,
  bruteForceCriticalPath,
  generateDiamondChain,
  compareNaiveVsOptimal,
};
