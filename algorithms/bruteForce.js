/**
 * Brute-Force / Naive Algorithms & Comparison Benchmark for TaskFlow (RescueFlow)
 *
 * Kept separate from the optimal production modules so Member 2's backend always uses
 * the fast algorithms by default, while your team can still demonstrate and benchmark
 * brute-force vs. optimal time complexity for reports, demos, and viva.
 *
 * Included comparisons:
 *   1. Topological Sort:     Naive repeated full scan O(V^2 + VE)       vs Kahn's Queue O(V + E)
 *   2. Cycle Detection:      Naive DFS from every node O(V * (V + E))   vs 3-Color DFS / Kahn's O(V + E)
 *   3. Priority Scheduling:  Naive rescan + full sort O(V^2 log V + VE) vs Binary Min-Heap O((V + E) log V)
 *   4. Critical Path:        Naive all-paths recursion O(2^V)           vs Dynamic Programming O(V + E)
 *
 * Run comparison directly:
 *   node algorithms/bruteForce.js
 */

const { buildGraph } = require('./graphBuilder');
const { topologicalSort } = require('./topologicalSort');
const { compareTasks, scheduleByPriority } = require('./priorityScheduler');
const { calculateCriticalPath } = require('./criticalPath');
const { generateRandomDag, measureMs } = require('./benchmark');

/**
 * Brute-force Topological Sort — O(V^2 + VE).
 * Repeatedly scans every unplaced task to check whether all of its dependencies
 * have already been placed in `order`.
 *
 * @param {Array<Object>} tasks
 * @returns {{ valid: boolean, hasCycle: boolean, order: string[], errors: string[] }}
 */
function bruteForceTopologicalSort(tasks) {
  const graph = buildGraph(tasks);
  if (!graph.valid) {
    const selfLoop = graph.errors.some((e) => e.includes('cannot depend on itself'));
    return { valid: false, hasCycle: selfLoop, order: [], errors: graph.errors };
  }

  const allTasks = Array.from(graph.taskMap.values());
  const placed = new Set();
  const order = [];

  while (order.length < allTasks.length) {
    let foundNext = false;

    for (const task of allTasks) {
      if (placed.has(task.id)) {
        continue;
      }

      let allDepsPlaced = true;
      for (const depId of task.dependencies) {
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
      return {
        valid: false,
        hasCycle: true,
        order: [],
        errors: ['Circular dependency detected (brute-force scan).'],
      };
    }
  }

  return { valid: true, hasCycle: false, order, errors: [] };
}

/**
 * Brute-force Cycle Detection — O(V * (V + E)) worst case.
 * Starts a brand-new DFS from every node to check if any path returns to that start node.
 *
 * @param {Array<Object>} tasks
 * @returns {{ valid: boolean, hasCycle: boolean, cycle: string[], errors: string[] }}
 */
function bruteForceCycleDetection(tasks) {
  const graph = buildGraph(tasks);
  if (!graph.valid) {
    const selfLoop = graph.errors.some((e) => e.includes('cannot depend on itself'));
    return { valid: false, hasCycle: selfLoop, cycle: [], errors: graph.errors };
  }

  const { adjList } = graph;

  for (const startNode of adjList.keys()) {
    const visited = new Set([startNode]);
    const path = [startNode];

    function dfs(node) {
      const neighbors = adjList.get(node) || [];
      for (const next of neighbors) {
        if (next === startNode) {
          return [...path, startNode];
        }
        if (!visited.has(next)) {
          visited.add(next);
          path.push(next);
          const found = dfs(next);
          if (found) {
            return found;
          }
          path.pop();
        }
      }
      return null;
    }

    const cycle = dfs(startNode);
    if (cycle) {
      return {
        valid: false,
        hasCycle: true,
        cycle,
        errors: [`Circular dependency detected: ${cycle.join(' -> ')}.`],
      };
    }
  }

  return { valid: true, hasCycle: false, cycle: [], errors: [] };
}

/**
 * Brute-force Priority Scheduler — O(V^2 log V + VE).
 * On every step, rescans ALL unscheduled tasks to collect ready ones,
 * then sorts the entire ready array instead of using a Min-Heap.
 *
 * @param {Array<Object>} tasks
 * @returns {{ valid: boolean, hasCycle: boolean, executionOrder: string[], errors: string[] }}
 */
function bruteForcePrioritySchedule(tasks) {
  const graph = buildGraph(tasks);
  if (!graph.valid) {
    const selfLoop = graph.errors.some((e) => e.includes('cannot depend on itself'));
    return { valid: false, hasCycle: selfLoop, executionOrder: [], errors: graph.errors };
  }

  const allTasks = Array.from(graph.taskMap.values());
  const scheduled = new Set();
  const executionOrder = [];

  while (executionOrder.length < allTasks.length) {
    const ready = [];

    for (const task of allTasks) {
      if (scheduled.has(task.id)) {
        continue;
      }
      let allDepsDone = true;
      for (const depId of task.dependencies) {
        if (!scheduled.has(depId)) {
          allDepsDone = false;
          break;
        }
      }
      if (allDepsDone) {
        ready.push(task);
      }
    }

    if (ready.length === 0) {
      return {
        valid: false,
        hasCycle: true,
        executionOrder: [],
        errors: ['Circular dependency detected (brute-force priority schedule).'],
      };
    }

    ready.sort(compareTasks);
    const chosen = ready[0];
    scheduled.add(chosen.id);
    executionOrder.push(chosen.id);
  }

  return { valid: true, hasCycle: false, executionOrder, errors: [] };
}

/**
 * Brute-force Critical Path Method — Exponential O(2^V) on diamond DAGs.
 * Recursively enumerates EVERY path from every root task without memoization or DP.
 * Includes a `maxPaths` safety guard to prevent freezing on very large dense graphs.
 *
 * @param {Array<Object>} tasks
 * @param {{ maxPaths?: number }} [options]
 * @returns {{
 *   valid: boolean,
 *   hasCycle: boolean,
 *   projectDuration: number,
 *   criticalPath: string[],
 *   pathsExplored: number,
 *   truncated: boolean,
 *   errors: string[]
 * }}
 */
function bruteForceCriticalPath(tasks, options = {}) {
  const maxPaths = options.maxPaths || 2000000;
  const graph = buildGraph(tasks);
  if (!graph.valid) {
    const selfLoop = graph.errors.some((e) => e.includes('cannot depend on itself'));
    return {
      valid: false,
      hasCycle: selfLoop,
      projectDuration: 0,
      criticalPath: [],
      pathsExplored: 0,
      truncated: false,
      errors: graph.errors,
    };
  }

  // Guard against infinite recursion on cyclic input
  const cycleCheck = topologicalSort(graph);
  if (!cycleCheck.valid) {
    return {
      valid: false,
      hasCycle: cycleCheck.hasCycle,
      projectDuration: 0,
      criticalPath: [],
      pathsExplored: 0,
      truncated: false,
      errors: cycleCheck.errors,
    };
  }

  const { taskMap, adjList, inDegree } = graph;
  if (taskMap.size === 0) {
    return {
      valid: true,
      hasCycle: false,
      projectDuration: 0,
      criticalPath: [],
      pathsExplored: 0,
      truncated: false,
      errors: [],
    };
  }

  let bestDuration = -1;
  let bestPath = [];
  let pathsExplored = 0;
  let truncated = false;

  function dfs(nodeId, currentDuration, currentPath) {
    if (truncated) {
      return;
    }

    const totalDuration = currentDuration + taskMap.get(nodeId).duration;
    const neighbors = adjList.get(nodeId) || [];

    if (neighbors.length === 0) {
      pathsExplored += 1;
      if (totalDuration > bestDuration) {
        bestDuration = totalDuration;
        bestPath = [...currentPath];
      }
      if (pathsExplored >= maxPaths) {
        truncated = true;
      }
      return;
    }

    for (const nextId of neighbors) {
      currentPath.push(nextId);
      dfs(nextId, totalDuration, currentPath);
      currentPath.pop();
    }
  }

  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) {
      dfs(id, 0, [id]);
    }
  }

  return {
    valid: true,
    hasCycle: false,
    projectDuration: bestDuration,
    criticalPath: bestPath,
    pathsExplored,
    truncated,
    errors: truncated
      ? [`Stopped after exploring ${maxPaths} paths (graph too large for brute-force).`]
      : [],
  };
}

/**
 * Generates a chain of diamond layers with 2^layers distinct paths.
 * Ideal for demonstrating why DP CPM O(V + E) destroys brute-force recursion O(2^V).
 *
 * @param {number} layers
 * @returns {Array<Object>}
 */
function generateDiamondChain(layers) {
  const tasks = [];
  let prevLayer = ['START'];
  tasks.push({ id: 'START', taskName: 'Start', duration: 1, priority: 1, dependencies: [] });

  for (let l = 1; l <= layers; l += 1) {
    const a = `L${l}A`;
    const b = `L${l}B`;
    tasks.push({ id: a, taskName: `Layer ${l} A`, duration: l % 2 === 0 ? 3 : 2, priority: 1, dependencies: [...prevLayer] });
    tasks.push({ id: b, taskName: `Layer ${l} B`, duration: l % 2 === 0 ? 2 : 4, priority: 2, dependencies: [...prevLayer] });
    prevLayer = [a, b];
  }

  tasks.push({ id: 'END', taskName: 'End', duration: 1, priority: 1, dependencies: [...prevLayer] });
  return tasks;
}

/**
 * Runs side-by-side benchmarks comparing brute-force vs. optimal algorithms.
 */
function compareNaiveVsOptimal() {
  // Warm up V8 JIT
  const warm = generateRandomDag(20, 2, 7);
  bruteForceTopologicalSort(warm);
  topologicalSort(warm);
  bruteForcePrioritySchedule(warm);
  scheduleByPriority(warm);
  bruteForceCycleDetection(warm);
  bruteForceCriticalPath(generateDiamondChain(3));
  calculateCriticalPath(generateDiamondChain(3));

  const dagSizes = [50, 200, 500, 1000];
  const orderingResults = [];

  for (const size of dagSizes) {
    const tasks = generateRandomDag(size, 3, 42);
    const naiveTopo = measureMs(() => bruteForceTopologicalSort(tasks));
    const optTopo = measureMs(() => topologicalSort(tasks));
    const naivePrio = measureMs(() => bruteForcePrioritySchedule(tasks));
    const optPrio = measureMs(() => scheduleByPriority(tasks));
    const naiveCycle = measureMs(() => bruteForceCycleDetection(tasks));

    const prioMatch =
      JSON.stringify(naivePrio.result.executionOrder) === JSON.stringify(optPrio.result.executionOrder);

    orderingResults.push({
      tasks: size,
      naiveTopoMs: naiveTopo.ms,
      optimalTopoMs: optTopo.ms,
      naiveCycleMs: naiveCycle.ms,
      naivePrioMs: naivePrio.ms,
      optimalPrioMs: optPrio.ms,
      prioExactMatch: prioMatch,
    });
  }

  const diamondLayers = [4, 8, 12, 16];
  const cpmResults = [];

  for (const layers of diamondLayers) {
    const tasks = generateDiamondChain(layers);
    const naiveCpm = measureMs(() => bruteForceCriticalPath(tasks));
    const optCpm = measureMs(() => calculateCriticalPath(tasks));
    const durationMatch = naiveCpm.result.projectDuration === optCpm.result.projectDuration;

    cpmResults.push({
      diamondLayers: layers,
      tasks: tasks.length,
      pathsExplored: naiveCpm.result.pathsExplored,
      naiveCpmMs: naiveCpm.ms,
      optimalDpCpmMs: optCpm.ms,
      durationMatch,
    });
  }

  return { orderingResults, cpmResults };
}

if (require.main === module) {
  const { orderingResults, cpmResults } = compareNaiveVsOptimal();
  console.log('\n1. Brute-Force vs Optimal: Topological Sort, Cycle Detection & Priority Scheduling (ms)\n');
  console.table(orderingResults);
  console.log('\n2. Brute-Force Recursion O(2^V) vs Optimal DP O(V + E): Critical Path on Diamond DAGs (ms)\n');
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
