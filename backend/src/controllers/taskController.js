
const taskService = require('../services/taskService');
const { buildGraph } = require('../../../algorithms/graphBuilder');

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
  const task = req.body;

  const graph = buildGraph([task]);

  if (!task || !task.id || !task.taskName ||
      typeof task.duration !== 'number' ||
      !graph.valid) {
    return res.status(400).json({
      valid: false,
      errors: graph.errors.length ? graph.errors : ['Invalid task data']
    });
  }

  try {
    const created = taskService.createTask(task);
    return res.status(201).json({ valid: true, task: created });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      return res.status(409).json({ error: 'Task ID already exists' });
    }
    throw error;
  }
}

function updateTask(req, res) {
  const updated = taskService.updateTask(req.params.id, req.body);

  if (!updated) {
    return res.status(404).json({ error: 'Task not found' });
  }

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
  deleteTask
};
