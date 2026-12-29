const taskService = require('../services/taskService');
const { normalizePriority, normalizeStatus } = require('../../../algorithms/graphBuilder');
const { wouldCreateCycle } = require('../../../algorithms/topologicalSort');

function getTasks(req, res) {
  res.json({ valid: true, tasks: taskService.getAllTasks() });
}

function getTask(req, res) {
  const task = taskService.getTaskById(req.params.id);

  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json({ valid: true, task });
}

function createTask(req, res) {
  const raw = req.body;

  if (
    !raw ||
    typeof raw.id !== 'string' ||
    !raw.id.trim() ||
    typeof raw.taskName !== 'string' ||
    !raw.taskName.trim() ||
    typeof raw.duration !== 'number'
  ) {
    return res.status(400).json({
      valid: false,
      errors: ['Provide non-empty string "id", "taskName", and numeric "duration".'],
    });
  }

  const trimmedId = raw.id.trim();
  if (taskService.getTaskById(trimmedId)) {
    return res.status(409).json({
      valid: false,
      error: 'Task ID already exists',
      errors: [`Duplicate task ID detected: "${trimmedId}".`],
    });
  }

  const existingTasks = taskService.getAllTasks();
  const check = wouldCreateCycle(existingTasks, { ...raw, id: trimmedId });
  if (!check.valid) {
    return res.status(check.hasCycle ? 409 : 400).json({
      valid: false,
      hasCycle: check.hasCycle,
      cycle: check.cycle,
      errors: check.errors,
    });
  }

  const normalized = {
    ...raw,
    id: trimmedId,
    taskName: raw.taskName.trim(),
    priority: normalizePriority(raw.priority),
    status: normalizeStatus(raw.status),
  };

  try {
    const created = taskService.createTask(normalized);
    return res.status(201).json({ valid: true, task: created });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      return res.status(409).json({ error: 'Task ID already exists' });
    }
    throw error;
  }
}

function updateTask(req, res) {
  const existing = taskService.getTaskById(req.params.id);

  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const merged = { ...existing, ...req.body, id: existing.id };
  if (typeof merged.taskName !== 'string' || !merged.taskName.trim()) {
    return res.status(400).json({
      valid: false,
      errors: ['"taskName" must be a non-empty string.'],
    });
  }

  const existingTasks = taskService.getAllTasks();
  const check = wouldCreateCycle(existingTasks, merged);
  if (!check.valid) {
    return res.status(check.hasCycle ? 409 : 400).json({
      valid: false,
      hasCycle: check.hasCycle,
      cycle: check.cycle,
      errors: check.errors,
    });
  }

  const normalized = {
    ...merged,
    taskName: merged.taskName.trim(),
    priority: normalizePriority(merged.priority),
    status: normalizeStatus(merged.status),
  };

  const updated = taskService.updateTask(req.params.id, normalized);
  res.json({ valid: true, task: updated });
}

function deleteTask(req, res) {
  const deleted = taskService.deleteTask(req.params.id);

  if (!deleted) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json({ valid: true, message: 'Task deleted successfully' });
}

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
};
