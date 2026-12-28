const taskResourceService = require('../services/taskResourceService');
const db = require('../../database/db');

function assignResource(req, res) {
  const { taskId, resourceId, requiredQuantity } = req.body;

  if (!taskId || !resourceId ||
      typeof requiredQuantity !== 'number' ||
      !Number.isFinite(requiredQuantity) ||
      requiredQuantity <= 0) {
    return res.status(400).json({
      error: 'Valid taskId, resourceId and positive requiredQuantity are required'
    });
  }

  const taskExists = db.prepare(
    'SELECT id FROM tasks WHERE id = ?'
  ).get(taskId);

  const resourceExists = db.prepare(
    'SELECT id FROM resources WHERE id = ?'
  ).get(resourceId);

  if (!taskExists || !resourceExists) {
    return res.status(404).json({
      error: 'Task or resource not found'
    });
  }

  try {
    const requirements = taskResourceService.assignResource(
      taskId, resourceId, requiredQuantity
    );

    return res.status(201).json({
      valid: true,
      requirements
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'This resource is already assigned to the task'
      });
    }
    throw error;
  }
}

function getTaskResources(req, res) {
  const requirements = taskResourceService.getTaskResources(
    req.params.taskId
  );

  res.json({ valid: true, requirements });
}

function removeResource(req, res) {
  const removed = taskResourceService.removeResource(
    req.params.taskId,
    req.params.resourceId
  );

  if (!removed) {
    return res.status(404).json({
      error: 'Resource assignment not found'
    });
  }

  res.json({ valid: true, message: 'Resource assignment removed' });
}

module.exports = {
  assignResource,
  getTaskResources,
  removeResource
};