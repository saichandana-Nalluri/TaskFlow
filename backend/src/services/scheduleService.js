const { topologicalSort } = require('../../../algorithms/topologicalSort');

function getExecutionOrder(tasks) {
  const { orderedTasks, ...result } = topologicalSort(tasks);
  return result; // leaves out the full task copies
}

module.exports = { getExecutionOrder };