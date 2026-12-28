const resourceReadinessService = require('../services/resourceReadinessService');

function checkReadiness(req, res) {
  const result = resourceReadinessService.checkTaskReadiness(
    req.params.taskId
  );

  if (!result) {
    return res.status(404).json({
      valid: false,
      error: 'Task not found'
    });
  }

  res.json({
    valid: true,
    readiness: result
  });
}

module.exports = { checkReadiness };