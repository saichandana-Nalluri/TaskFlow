const { buildGraph } = require('../../../algorithms/graphBuilder');
const { topologicalSort } = require('../../../algorithms/topologicalSort');
const { calculateCriticalPath } = require('../../../algorithms/criticalPath');
const { scheduleByPriority } = require('../../../algorithms/priorityScheduler');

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

module.exports = { getExecutionOrder, getCriticalPath, getPriorityOrder };