import React, { useEffect, useState } from 'react';
import { STATUS_OPTIONS } from '../data/sampleProjects';

const EMPTY_FORM = {
  id: '',
  taskName: '',
  description: '',
  duration: '2',
  priority: '1',
  assignedTeam: '',
  status: 'Pending',
  startDate: '',
  dueDate: '',
  dependencies: [],
};

export default function TaskForm({ tasks, editingTask, onSave, onCancelEdit }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingTask) {
      setForm({
        id: editingTask.id,
        taskName: editingTask.taskName || '',
        description: editingTask.description || '',
        duration: String(editingTask.duration ?? 1),
        priority: String(editingTask.priority ?? 2),
        assignedTeam: editingTask.assignedTeam || '',
        status: editingTask.status || 'Pending',
        startDate: editingTask.startDate || '',
        dueDate: editingTask.dueDate || '',
        dependencies: Array.isArray(editingTask.dependencies) ? [...editingTask.dependencies] : [],
      });
      setError('');
    } else {
      const nextNum = tasks.length + 101;
      setForm({ ...EMPTY_FORM, id: `T${nextNum}` });
      setError('');
    }
  }, [editingTask, tasks.length]);

  const toggleDependency = (depId) => {
    setForm((prev) => ({
      ...prev,
      dependencies: prev.dependencies.includes(depId)
        ? prev.dependencies.filter((id) => id !== depId)
        : [...prev.dependencies, depId],
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const id = form.id.trim();
    const taskName = form.taskName.trim();
    const duration = Number(form.duration);

    if (!id) {
      setError('Task ID is required (e.g. T105).');
      return;
    }
    if (!taskName) {
      setError('Task name is required.');
      return;
    }
    if (!Number.isFinite(duration) || duration < 0) {
      setError('Duration must be a non-negative number of days.');
      return;
    }
    if (!editingTask && tasks.some((t) => t.id === id)) {
      setError(`Task ID "${id}" already exists.`);
      return;
    }
    if (form.dependencies.includes(id)) {
      setError('A task cannot depend on itself.');
      return;
    }

    setError('');
    onSave(
      {
        id,
        taskName,
        description: form.description.trim(),
        duration,
        priority: Number(form.priority),
        assignedTeam: form.assignedTeam.trim(),
        status: form.status,
        startDate: form.startDate,
        dueDate: form.dueDate,
        dependencies: form.dependencies,
      },
      editingTask ? editingTask.id : null
    );

    if (!editingTask) {
      setForm({ ...EMPTY_FORM, id: `T${tasks.length + 102}` });
    }
  };

  const availableDeps = tasks.filter((t) => t.id !== form.id.trim());

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{editingTask ? `Edit Task ${editingTask.id}` : 'Add Relief Task'}</h2>
          <p className="card-desc">
            {editingTask
              ? 'Update details or dependencies—schedule refreshes automatically.'
              : 'Add a task and select prerequisites to analyze dependencies.'}
          </p>
        </div>
      </div>

      <form className="form-grid" onSubmit={handleSubmit}>
        {error && <div className="banner error">{error}</div>}

        <div className="form-row">
          <div className="field">
            <label htmlFor="taskId">Task ID</label>
            <input
              id="taskId"
              type="text"
              value={form.id}
              onChange={(e) => setForm({ ...form, id: e.target.value })}
              placeholder="T105"
              disabled={Boolean(editingTask)}
            />
          </div>
          <div className="field">
            <label htmlFor="duration">Duration (days)</label>
            <input
              id="duration"
              type="number"
              min="0"
              step="0.5"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="taskName">Task Name</label>
          <input
            id="taskName"
            type="text"
            value={form.taskName}
            onChange={(e) => setForm({ ...form, taskName: e.target.value })}
            placeholder="e.g. Deploy medical kits"
          />
        </div>

        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            rows="2"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What needs to be accomplished..."
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="priority">Priority</label>
            <select
              id="priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="1">1 — High</option>
              <option value="2">2 — Medium</option>
              <option value="3">3 — Low</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="assignedTeam">Assigned Team</label>
          <input
            id="assignedTeam"
            type="text"
            value={form.assignedTeam}
            onChange={(e) => setForm({ ...form, assignedTeam: e.target.value })}
            placeholder="e.g. Medical Team"
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="startDate">Planned Start</label>
            <input
              id="startDate"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="dueDate">Due Date</label>
            <input
              id="dueDate"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label>Dependencies (must finish first)</label>
          <div className="dep-picker">
            {availableDeps.length === 0 ? (
              <span className="muted" style={{ fontSize: 12 }}>
                No other tasks available yet.
              </span>
            ) : (
              availableDeps.map((dep) => {
                const selected = form.dependencies.includes(dep.id);
                return (
                  <button
                    key={dep.id}
                    type="button"
                    className={`dep-chip ${selected ? 'selected' : ''}`}
                    onClick={() => toggleDependency(dep.id)}
                  >
                    <span className="mono">{dep.id}</span>
                    {selected ? '✓' : '+'}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="inline-actions">
          <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
            {editingTask ? 'Save Changes' : 'Add Task'}
          </button>
          {editingTask && (
            <button type="button" className="btn btn-secondary" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
