const db = require('../../database/db');

function assignResource(taskId, resourceId, requiredQuantity) {
  db.prepare(`
    INSERT INTO task_resources
    (taskId, resourceId, requiredQuantity)
    VALUES (?, ?, ?)
  `).run(taskId, resourceId, requiredQuantity);

  return getTaskResources(taskId);
}

function getTaskResources(taskId) {
  return db.prepare(`
    SELECT
      r.id,
      r.name,
      r.category,
      r.quantity AS availableQuantity,
      r.unit,
      tr.requiredQuantity
    FROM task_resources tr
    JOIN resources r ON tr.resourceId = r.id
    WHERE tr.taskId = ?
  `).all(taskId);
}

function removeResource(taskId, resourceId) {
  return db.prepare(`
    DELETE FROM task_resources
    WHERE taskId = ? AND resourceId = ?
  `).run(taskId, resourceId).changes > 0;
}

module.exports = {
  assignResource,
  getTaskResources,
  removeResource
};