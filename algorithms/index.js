/**
 * TaskFlow (RescueFlow) — Algorithms Module Entry Point
 *
 * Single import for Member 2's backend:
 *   const algorithms = require('./algorithms');
 */

const { buildGraph, normalizePriority, normalizeStatus } = require('./graphBuilder');
const { findCycle, topologicalSort, wouldCreateCycle } = require('./topologicalSort');
const { MinHeap, compareTasks, scheduleByPriority, getReadyTasks } = require('./priorityScheduler');
const { calculateCriticalPath } = require('./criticalPath');
const { analyzeDelay, checkDueDateRisks } = require('./delayAnalysis');
const { generateRandomDag, runBenchmarks } = require('./benchmark');
const {
  bruteForceTopologicalSort,
  bruteForceCycleDetection,
  bruteForcePrioritySchedule,
  bruteForceCriticalPath,
  generateDiamondChain,
  compareNaiveVsOptimal,
} = require('./bruteForce');

/**
 * Runs the full analysis pipeline in a single call for a project's task list.
 * Reuses one validated graph object across topological sort, priority scheduling,
 * critical path analysis, ready-task detection, and due-date risk checking.
 *
 * @param {Array<Object>} tasks
 * @param {{ projectStartDate?: string }} [options]
 * @returns {Object}
 */
function analyzeTasks(tasks, options = {}) {
  const graph = buildGraph(tasks);

  if (!graph.valid) {
    const selfLoopError = graph.errors.find((err) => err.includes('cannot depend on itself'));
    return {
      valid: false,
      hasCycle: Boolean(selfLoopError),
      cycle: [],
      errors: graph.errors,
      executionOrder: [],
      priorityExecutionOrder: [],
      levels: {},
      projectDuration: 0,
      criticalPath: [],
      criticalTasks: [],
      schedule: {},
      orderedSchedule: [],
      nodes: [],
      edges: [],
      readyIds: [],
      readyTasks: [],
      blockedIds: [],
      blockedTasks: [],
      atRiskTasks: [],
      onTrackTasks: [],
    };
  }

  const topo = topologicalSort(graph);
  if (!topo.valid) {
    return {
      valid: false,
      hasCycle: topo.hasCycle,
      cycle: topo.cycle,
      errors: topo.errors,
      executionOrder: [],
      priorityExecutionOrder: [],
      levels: {},
      projectDuration: 0,
      criticalPath: [],
      criticalTasks: [],
      schedule: {},
      orderedSchedule: [],
      nodes: [],
      edges: [],
      readyIds: [],
      readyTasks: [],
      blockedIds: [],
      blockedTasks: [],
      atRiskTasks: [],
      onTrackTasks: [],
    };
  }

  const prio = scheduleByPriority(graph);
  const cpm = calculateCriticalPath(graph, options);
  const ready = getReadyTasks(graph);
  const risks = checkDueDateRisks(tasks, options);

  return {
    valid: true,
    hasCycle: false,
    cycle: [],
    errors: [],
    executionOrder: topo.order,
    priorityExecutionOrder: prio.executionOrder,
    levels: topo.levels,
    projectDuration: cpm.projectDuration,
    criticalPath: cpm.criticalPath,
    criticalTasks: cpm.criticalTasks,
    schedule: cpm.schedule,
    orderedSchedule: cpm.orderedSchedule,
    nodes: cpm.nodes,
    edges: cpm.edges,
    readyIds: ready.readyIds,
    readyTasks: ready.readyTasks,
    blockedIds: ready.blockedIds,
    blockedTasks: ready.blockedTasks,
    projectStartDate: risks.projectStartDate,
    atRiskTasks: risks.atRiskTasks,
    onTrackTasks: risks.onTrackTasks,
  };
}

module.exports = {
  // All-in-one pipeline
  analyzeTasks,

  // Graph & validation
  buildGraph,
  normalizePriority,
  normalizeStatus,

  // Topological sort & cycle detection
  findCycle,
  topologicalSort,
  wouldCreateCycle,

  // Priority queue scheduling & Kanban helper
  MinHeap,
  compareTasks,
  scheduleByPriority,
  getReadyTasks,

  // Critical Path Method (DP)
  calculateCriticalPath,

  // Delay analysis & risk checks
  analyzeDelay,
  checkDueDateRisks,

  // Benchmarking
  generateRandomDag,
  runBenchmarks,

  // Brute-force / naive implementations & comparisons (for benchmarking & demos)
  bruteForceTopologicalSort,
  bruteForceCycleDetection,
  bruteForcePrioritySchedule,
  bruteForceCriticalPath,
  generateDiamondChain,
  compareNaiveVsOptimal,
};
