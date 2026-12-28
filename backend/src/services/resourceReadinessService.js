const db = require('../../database/db');

function checkTaskReadiness(taskId) {
  const task = db.prepare(
    'SELECT * FROM tasks WHERE id = ?'
  ).get(taskId);

  if (!task) return null;

  const resources = db.prepare(`
    SELECT
      r.id AS resourceId,
      r.name,
      r.quantity AS availableQuantity,
      r.unit,
      tr.requiredQuantity
    FROM task_resources tr
    JOIN resources r ON tr.resourceId = r.id
    WHERE tr.taskId = ?
  `).all(taskId);

  const checkedResources = resources.map(resource => {
    const shortage = Math.max(
      0,
      resource.requiredQuantity - resource.availableQuantity
    );

    return {
      ...resource,
      shortage,
      ready: shortage === 0
    };
  });

  return {
    taskId,
    taskName: task.taskName,
    ready: checkedResources.every(resource => resource.ready),
    resources: checkedResources
  };
}

module.exports = { checkTaskReadiness };