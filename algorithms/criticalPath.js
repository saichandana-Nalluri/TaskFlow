/**
 * Critical Path Method (CPM) via Dynamic Programming for TaskFlow (RescueFlow)
 *
 * Uses topological ordering (O(V + E)) to run:
 *   - Forward pass DP:  earliestStart, earliestFinish, total projectDuration
 *   - Backward pass DP: latestFinish, latestStart, slack (float)
 *   - Critical path extraction: tasks with 0 slack + graph edges on critical chains
 *
 * Optionally maps relative day offsets into calendar dates when options.projectStartDate is provided.
 */

const { buildGraph } = require('./graphBuilder');
const { topologicalSort } = require('./topologicalSort');

const EPSILON = 1e-9;

function parseUtcDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return null;
  }
  const time = Date.parse(dateStr);
  if (Number.isNaN(time)) {
    return null;
  }
  const d = new Date(time);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function addDaysIso(baseUtcMs, days) {
  const msPerDay = 24 * 60 * 60 * 1000;
  const result = new Date(baseUtcMs + days * msPerDay);
  return result.toISOString().slice(0, 10);
}

function roundFloat(val) {
  return Math.abs(val) < EPSILON ? 0 : Math.round(val * 1e6) / 1e6;
}

/**
 * Extracts a single contiguous critical path chain from a start task to a finishing task.
 *
 * @param {string[]} order
 * @param {Map<string, string[]>} adjList
 * @param {Object<string, number>} earliestStart
 * @param {Object<string, number>} earliestFinish
 * @param {Set<string>} criticalSet
 * @param {number} projectDuration
 * @returns {string[]}
 */
function extractPrimaryCriticalPath(
  order,
  adjList,
  earliestStart,
  earliestFinish,
  criticalSet,
  projectDuration
) {
  const startNode = order.find(
    (id) => criticalSet.has(id) && Math.abs(earliestStart[id]) < EPSILON
  );
  if (!startNode) {
    return [];
  }

  const path = [startNode];
  let current = startNode;

  while (Math.abs(earliestFinish[current] - projectDuration) >= EPSILON) {
    const dependents = adjList.get(current) || [];
    const next = dependents.find(
      (depId) =>
        criticalSet.has(depId) && Math.abs(earliestStart[depId] - earliestFinish[current]) < EPSILON
    );
    if (!next) {
      break;
    }
    path.push(next);
    current = next;
  }

  return path;
}

/**
 * Computes the Critical Path, total minimum project duration, slack values,
 * per-task schedule, and graph visualization data (nodes + edges).
 *
 * @param {Array<Object>|Object} input - Task array or graph object from buildGraph()
 * @param {{ projectStartDate?: string }} [options]
 * @returns {{
 *   valid: boolean,
 *   hasCycle: boolean,
 *   cycle: string[],
 *   projectDuration: number,
 *   criticalPath: string[],
 *   criticalTasks: string[],
 *   schedule: Object<string, Object>,
 *   orderedSchedule: Object[],
 *   nodes: Object[],
 *   edges: Array<{ from: string, to: string, isCritical: boolean }>,
 *   errors: string[]
 * }}
 */
function calculateCriticalPath(input, options = {}) {
  const graph = Array.isArray(input) || !input || !input.taskMap ? buildGraph(input) : input;
  const topo = topologicalSort(graph);

  if (!topo.valid) {
    return {
      valid: false,
      hasCycle: topo.hasCycle,
      cycle: topo.cycle,
      projectDuration: 0,
      criticalPath: [],
      criticalTasks: [],
      schedule: {},
      orderedSchedule: [],
      nodes: [],
      edges: [],
      errors: topo.errors,
    };
  }

  const { taskMap, adjList, reverseAdjList, edges: rawEdges } = graph;
  const { order, levels } = topo;

  if (order.length === 0) {
    return {
      valid: true,
      hasCycle: false,
      cycle: [],
      projectDuration: 0,
      criticalPath: [],
      criticalTasks: [],
      schedule: {},
      orderedSchedule: [],
      nodes: [],
      edges: [],
      errors: [],
    };
  }

  // Forward pass DP: Earliest Start (ES) and Earliest Finish (EF)
  const earliestStart = {};
  const earliestFinish = {};
  let projectDuration = 0;

  for (const id of order) {
    const task = taskMap.get(id);
    const deps = reverseAdjList.get(id) || [];
    let es = 0;

    for (const depId of deps) {
      if (earliestFinish[depId] > es) {
        es = earliestFinish[depId];
      }
    }

    const ef = es + task.duration;
    earliestStart[id] = roundFloat(es);
    earliestFinish[id] = roundFloat(ef);

    if (ef > projectDuration) {
      projectDuration = ef;
    }
  }
  projectDuration = roundFloat(projectDuration);

  // Backward pass DP: Latest Finish (LF), Latest Start (LS), and Slack
  const latestStart = {};
  const latestFinish = {};
  const slack = {};

  for (let i = order.length - 1; i >= 0; i -= 1) {
    const id = order[i];
    const task = taskMap.get(id);
    const dependents = adjList.get(id) || [];
    let lf = projectDuration;

    if (dependents.length > 0) {
      lf = Infinity;
      for (const nextId of dependents) {
        if (latestStart[nextId] < lf) {
          lf = latestStart[nextId];
        }
      }
    }

    const ls = lf - task.duration;
    latestFinish[id] = roundFloat(lf);
    latestStart[id] = roundFloat(ls);
    slack[id] = roundFloat(ls - earliestStart[id]);
  }

  const criticalTasks = order.filter((id) => Math.abs(slack[id]) < EPSILON);
  const criticalSet = new Set(criticalTasks);
  const criticalPath = extractPrimaryCriticalPath(
    order,
    adjList,
    earliestStart,
    earliestFinish,
    criticalSet,
    projectDuration
  );

  const baseUtcMs = parseUtcDate(options.projectStartDate);
  const schedule = {};
  const orderedSchedule = [];
  const nodes = [];

  for (const id of order) {
    const task = taskMap.get(id);
    const isCritical = criticalSet.has(id);
    const entry = {
      id,
      taskName: task.taskName,
      duration: task.duration,
      priority: task.priority,
      status: task.status,
      dependencies: task.dependencies,
      level: levels[id],
      earliestStart: earliestStart[id],
      earliestFinish: earliestFinish[id],
      latestStart: latestStart[id],
      latestFinish: latestFinish[id],
      slack: slack[id],
      isCritical,
    };

    if (baseUtcMs !== null) {
      entry.plannedStartDate = addDaysIso(baseUtcMs, earliestStart[id]);
      entry.plannedEndDate = addDaysIso(baseUtcMs, earliestFinish[id]);
    }

    schedule[id] = entry;
    orderedSchedule.push(entry);
    nodes.push({
      id,
      taskName: task.taskName,
      duration: task.duration,
      priority: task.priority,
      status: task.status,
      level: levels[id],
      earliestStart: earliestStart[id],
      earliestFinish: earliestFinish[id],
      latestStart: latestStart[id],
      latestFinish: latestFinish[id],
      slack: slack[id],
      isCritical,
    });
  }

  const edges = rawEdges.map(({ from, to }) => ({
    from,
    to,
    isCritical:
      criticalSet.has(from) &&
      criticalSet.has(to) &&
      Math.abs(earliestStart[to] - earliestFinish[from]) < EPSILON,
  }));

  return {
    valid: true,
    hasCycle: false,
    cycle: [],
    projectDuration,
    criticalPath,
    criticalTasks,
    schedule,
    orderedSchedule,
    nodes,
    edges,
    errors: [],
  };
}

module.exports = {
  calculateCriticalPath,
};
