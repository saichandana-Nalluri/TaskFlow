
const db = require('../../database/db');

function getAllTasks() {
  return db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC')
    .all()
    .map(task => ({
      ...task,
      dependencies: JSON.parse(task.dependencies)
    }));
}

function getTaskById(id) {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);

  if (!task) return null;

  return {
    ...task,
    dependencies: JSON.parse(task.dependencies)
  };
}

function createTask(task) {
  db.prepare(`
    INSERT INTO tasks
    (id, taskName, description, duration, dependencies, priority, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    task.id,
    task.taskName,
    task.description || '',
    task.duration,
    JSON.stringify(task.dependencies || []),
    task.priority ?? 2,
    task.status || 'Pending'
  );

  return getTaskById(task.id);
}

function updateTask(id, task) {
  const existing = getTaskById(id);

  if (!existing) return null;

  const updated = { ...existing, ...task, id };

  db.prepare(`
    UPDATE tasks
    SET taskName = ?, description = ?, duration = ?,
        dependencies = ?, priority = ?, status = ?,
        updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    updated.taskName,
    updated.description || '',
    updated.duration,
    JSON.stringify(updated.dependencies || []),
    updated.priority ?? 2,
    updated.status || 'Pending',
    id
  );

  return getTaskById(id);
}

function deleteTask(id) {
  return db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0;
}

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask
};
