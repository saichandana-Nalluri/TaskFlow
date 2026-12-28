const { buildGraph } = require('../../../algorithms/graphBuilder');
const { topologicalSort } = require('../../../algorithms/topologicalSort');
const { calculateCriticalPath } = require('../../../algorithms/criticalPath');
const { scheduleByPriority } = require('../../../algorithms/priorityScheduler');
const { analyzeDelay } = require('../../../algorithms/delayAnalysis');

function getExecutionOrder(tasks) {
  const { orderedTasks, ...result } = topologicalSort(tasks);
  return result;
}

function getCriticalPath(tasks) {
  const graph = buildGraph(tasks);
  const check = getExecutionOrder(graph);

  if (!check.valid) {
    return check;
  }
  return { valid: true, ...calculateCriticalPath(graph) };
}

function getPriorityOrder(tasks) {
  const { scheduledTasks, ...result } = scheduleByPriority(tasks);
  return result;
}

function getDelayImpact(tasks, { taskId, delayDays }) {
  return analyzeDelay(tasks, taskId, delayDays);
}

module.exports = { getExecutionOrder, getCriticalPath, getPriorityOrder, getDelayImpact };