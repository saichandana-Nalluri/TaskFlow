/**
 * Topological Sort (Kahn's Algorithm) & Cycle Detection for TaskFlow (RescueFlow)
 *
 * Uses buildGraph() to validate input and construct the dependency graph.
 * - Runs Kahn's Algorithm (O(V + E)) to compute a valid execution order and topological levels.
 * - If a cycle exists, runs 3-color DFS (O(V + E)) to extract the exact cycle path.
 * - Provides wouldCreateCycle() so the backend can validate POST/PUT task changes before saving.
 */

const { buildGraph } = require('./graphBuilder');

/**
 * Finds one cycle path in a directed graph using 3-color DFS.
 * Returns an array like ["A", "B", "C", "A"] if a cycle exists, or null if acyclic.
 *
 * @param {Map<string, string[]>} adjList
 * @returns {string[]|null}
 */
function findCycle(adjList) {
  const UNVISITED = 0;
  const VISITING = 1;
  const VISITED = 2;

  const state = new Map();
  const stack = [];
  const stackIndex = new Map();

  for (const node of adjList.keys()) {
    state.set(node, UNVISITED);
  }

  function dfs(node) {
    state.set(node, VISITING);
    stackIndex.set(node, stack.length);
    stack.push(node);

    const neighbors = adjList.get(node) || [];
    for (const next of neighbors) {
      const nextState = state.get(next);
      if (nextState === VISITING) {
        const startIdx = stackIndex.get(next);
        return [...stack.slice(startIdx), next];
      }
      if (nextState === UNVISITED) {
        const found = dfs(next);
        if (found) {
          return found;
        }
      }
    }

    stack.pop();
    stackIndex.delete(node);
    state.set(node, VISITED);
    return null;
  }

  for (const node of adjList.keys()) {
    if (state.get(node) === UNVISITED) {
      const cycle = dfs(node);
      if (cycle) {
        return cycle;
      }
    }
  }

  return null;
}

/**
 * Computes topological execution order and levels using Kahn's Algorithm.
 * Accepts either a raw tasks array or a pre-built graph object from buildGraph().
 *
 * @param {Array<Object>|Object} input - Task array or graph object from buildGraph()
 * @returns {{
 *   valid: boolean,
 *   hasCycle: boolean,
 *   cycle: string[],
 *   order: string[],
 *   orderedTasks: Object[],
 *   levels: Object<string, number>,
 *   errors: string[]
 * }}
 */
function topologicalSort(input) {
  const graph = Array.isArray(input) || !input || !input.taskMap ? buildGraph(input) : input;

  if (!graph.valid) {
    // Check if the only issue includes a self-dependency so we can still flag cycle info clearly
    const selfLoopError = graph.errors.find((err) => err.includes('cannot depend on itself'));
    return {
      valid: false,
      hasCycle: Boolean(selfLoopError),
      cycle: [],
      order: [],
      orderedTasks: [],
      levels: {},
      errors: graph.errors,
    };
  }

  const { taskMap, adjList, inDegree } = graph;
  const remainingInDegree = new Map(inDegree);
  const queue = [];
  const levels = {};

  for (const [id, deg] of remainingInDegree.entries()) {
    if (deg === 0) {
      queue.push(id);
      levels[id] = 0;
    }
  }

  const order = [];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    order.push(current);

    const dependents = adjList.get(current) || [];
    for (const next of dependents) {
      const candidateLevel = levels[current] + 1;
      if (levels[next] === undefined || candidateLevel > levels[next]) {
        levels[next] = candidateLevel;
      }

      const updatedDegree = remainingInDegree.get(next) - 1;
      remainingInDegree.set(next, updatedDegree);
      if (updatedDegree === 0) {
        queue.push(next);
      }
    }
  }

  if (order.length !== taskMap.size) {
    const cycle = findCycle(adjList) || [];
    const cycleMessage =
      cycle.length > 0
        ? `Circular dependency detected: ${cycle.join(' -> ')}.`
        : 'Circular dependency detected.';
    return {
      valid: false,
      hasCycle: true,
      cycle,
      order: [],
      orderedTasks: [],
      levels: {},
      errors: [cycleMessage],
    };
  }

  return {
    valid: true,
    hasCycle: false,
    cycle: [],
    order,
    orderedTasks: order.map((id) => taskMap.get(id)),
    levels,
    errors: [],
  };
}

/**
 * Checks whether adding or updating a single task would introduce invalid dependencies or a cycle.
 * Useful for Member 2's backend before saving a POST /tasks or PUT /tasks/:id change.
 *
 * @param {Array<Object>} existingTasks
 * @param {Object} candidateTask
 * @returns {{
 *   valid: boolean,
 *   hasCycle: boolean,
 *   cycle: string[],
 *   errors: string[]
 * }}
 */
function wouldCreateCycle(existingTasks, candidateTask) {
  if (!Array.isArray(existingTasks)) {
    return {
      valid: false,
      hasCycle: false,
      cycle: [],
      errors: ['existingTasks must be an array.'],
    };
  }

  if (!candidateTask || typeof candidateTask !== 'object') {
    return {
      valid: false,
      hasCycle: false,
      cycle: [],
      errors: ['candidateTask must be an object.'],
    };
  }

  const candidateId = typeof candidateTask.id === 'string' ? candidateTask.id.trim() : '';
  const mergedTasks = candidateId
    ? existingTasks.filter((t) => !(t && typeof t.id === 'string' && t.id.trim() === candidateId))
    : [...existingTasks];

  mergedTasks.push(candidateTask);

  const result = topologicalSort(mergedTasks);
  return {
    valid: result.valid,
    hasCycle: result.hasCycle,
    cycle: result.cycle,
    errors: result.errors,
  };
}

module.exports = {
  findCycle,
  topologicalSort,
  wouldCreateCycle,
};
