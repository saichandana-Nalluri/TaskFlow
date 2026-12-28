const scheduleService = require('../services/scheduleService');

function getExecutionOrder(req, res) {
  const tasks = req.body?.tasks;

  if (!Array.isArray(tasks)) {
    return res.status(400).json({ valid: false, errors: ['"tasks" must be an array.'] });
  }

  const result = scheduleService.getExecutionOrder(tasks);

  if (result.valid) {
    return res.status(200).json(result);
  }
  return res.status(result.hasCycle ? 409 : 400).json(result);
}

module.exports = { getExecutionOrder };