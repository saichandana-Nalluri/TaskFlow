import React, { useState } from 'react';
import { PRIORITY_LABELS, STATUS_OPTIONS } from '../data/sampleProjects';

function priorityBadgeClass(priority) {
  if (priority === 1) return 'badge badge-high';
  if (priority === 3) return 'badge badge-low';
  return 'badge badge-medium';
}

export default function TaskTable({
  tasks,
  criticalSchedule,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  const [query, setQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const filtered = tasks.filter((task) => {
    const matchesQuery =
      !query.trim() ||
      task.id.toLowerCase().includes(query.toLowerCase()) ||
      task.taskName.toLowerCase().includes(query.toLowerCase()) ||
      (task.assignedTeam || '').toLowerCase().includes(query.toLowerCase());
    const matchesPriority = filterPriority === 'all' || String(task.priority) === filterPriority;
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
    return matchesQuery && matchesPriority && matchesStatus;
  });

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Tasks ({filtered.length})</h2>
          <p className="card-desc">Critical tasks are highlighted based on the live CPM response.</p>
        </div>
        <div className="inline-actions">
          <input
            type="text"
            className="control-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, name, team..."
            style={{ width: 185, padding: '6px 10px', fontSize: 12.5 }}
          />
          <select
            className="control-input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{ width: 135, padding: '6px 10px', fontSize: 12.5 }}
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <select
            className="control-input"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            style={{ width: 130, padding: '6px 10px', fontSize: 12.5 }}
          >
            <option value="all">All Priorities</option>
            <option value="1">High</option>
            <option value="2">Medium</option>
            <option value="3">Low</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">No tasks match the current filter. Add a task on the left.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Duration</th>
                <th>Priority</th>
                <th>Dependencies</th>
                <th>Slack</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((task) => {
                const sched = criticalSchedule?.[task.id];
                const isCritical = Boolean(sched?.isCritical);
                return (
                  <tr key={task.id} className={isCritical ? 'row-critical' : ''}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="mono" style={{ fontWeight: 700, fontSize: 12 }}>
                          {task.id}
                        </span>
                        {isCritical && <span className="badge badge-critical">Critical</span>}
                      </div>
                      <div style={{ fontWeight: 600 }}>{task.taskName}</div>
                      {task.assignedTeam && (
                        <div className="muted" style={{ fontSize: 12 }}>
                          {task.assignedTeam}
                        </div>
                      )}
                    </td>
                    <td className="mono">{task.duration}d</td>
                    <td>
                      <span className={priorityBadgeClass(task.priority)}>
                        {PRIORITY_LABELS[task.priority] || 'Medium'}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {task.dependencies.length > 0 ? task.dependencies.join(', ') : 'None'}
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {sched ? `${sched.slack}d` : '—'}
                    </td>
                    <td>
                      <select
                        className="control-input"
                        value={task.status}
                        onChange={(e) => onStatusChange(task.id, e.target.value)}
                        style={{ padding: '4px 8px', fontSize: 12, width: 'auto' }}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="inline-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEdit(task)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDelete(task.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
