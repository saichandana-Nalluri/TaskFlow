import React from 'react';
import { PRIORITY_LABELS, STATUS_OPTIONS } from '../data/sampleProjects';

function priorityBadgeClass(priority) {
  if (priority === 1) return 'badge badge-high';
  if (priority === 3) return 'badge badge-low';
  return 'badge badge-medium';
}

export default function KanbanBoard({ tasks, criticalSchedule, onStatusChange, onEdit }) {
  const statusMap = new Map(tasks.map((t) => [t.id, t.status]));

  const isReady = (task) =>
    task.status === 'Pending' &&
    task.dependencies.every((depId) => statusMap.get(depId) === 'Completed');

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Kanban Board</h2>
          <p className="card-desc">
            Track task progress across teams. Pending tasks automatically show whether they are{' '}
            <strong>Ready</strong> (all dependencies completed) or <strong>Blocked</strong>.
          </p>
        </div>
      </div>

      <div className="kanban-grid">
        {STATUS_OPTIONS.map((columnStatus) => {
          const columnTasks = tasks
            .filter((t) => t.status === columnStatus)
            .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));

          return (
            <div key={columnStatus} className="kanban-col">
              <div className="kanban-col-header">
                <span>{columnStatus}</span>
                <span className="badge badge-slack">{columnTasks.length}</span>
              </div>

              {columnTasks.length === 0 ? (
                <div className="empty-state" style={{ padding: '24px 8px' }}>
                  No {columnStatus.toLowerCase()} tasks
                </div>
              ) : (
                columnTasks.map((task) => {
                  const sched = criticalSchedule?.[task.id];
                  const critical = Boolean(sched?.isCritical);
                  const ready = isReady(task);

                  return (
                    <article
                      key={task.id}
                      className={`kanban-card ${critical ? 'critical' : ''}`}
                    >
                      <div className="kanban-card-top">
                        <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                          {task.id}
                        </span>
                        <div className="inline-actions">
                          {critical && <span className="badge badge-critical">Critical</span>}
                          <span className={priorityBadgeClass(task.priority)}>
                            {PRIORITY_LABELS[task.priority] || 'Medium'}
                          </span>
                        </div>
                      </div>

                      <h3 className="kanban-card-title">{task.taskName}</h3>

                      {task.description && (
                        <p className="muted" style={{ margin: 0, fontSize: 12 }}>
                          {task.description}
                        </p>
                      )}

                      <div className="kanban-card-meta">
                        <span>{task.duration}d</span>
                        {task.assignedTeam && <span>• {task.assignedTeam}</span>}
                        {sched && <span>• Slack: {sched.slack}d</span>}
                        {task.status === 'Pending' && (
                          <span className={`badge ${ready ? 'badge-ready' : 'badge-blocked'}`}>
                            {ready ? 'Ready' : 'Blocked'}
                          </span>
                        )}
                      </div>

                      {task.dependencies.length > 0 && (
                        <div className="muted mono" style={{ fontSize: 11.5 }}>
                          Deps: {task.dependencies.join(', ')}
                        </div>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          paddingTop: 4,
                        }}
                      >
                        <select
                          aria-label={`Change status for ${task.id}`}
                          value={task.status}
                          onChange={(e) => onStatusChange(task.id, e.target.value)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            border: '1px solid var(--border-strong)',
                            fontSize: 12,
                            background: '#fff',
                          }}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              Move to: {opt}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEdit(task)}
                        >
                          Edit
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
