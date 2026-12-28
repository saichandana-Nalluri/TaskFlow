import React from 'react';
import { PRIORITY_LABELS } from '../data/sampleProjects';

const PRIORITY_GROUPS = [
  { value: 1, title: 'High Priority (1)', badge: 'badge-high' },
  { value: 2, title: 'Medium Priority (2)', badge: 'badge-medium' },
  { value: 3, title: 'Low Priority (3)', badge: 'badge-low' },
];

export default function PriorityPanel({ tasks, priorityOrder = [], criticalSchedule }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="banner info">
        <div>
          <strong>How priority scheduling works:</strong> Priority is applied{' '}
          <strong>among tasks that are ready to execute</strong> (all prerequisites satisfied). Dependencies are
          always respected—a High-priority task still waits for its Medium/Low prerequisites to finish first.
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Priority Execution Order (Min-Heap)</h2>
            <p className="card-desc">
              Returned directly by <code>POST /api/schedule/priority</code>.
            </p>
          </div>
        </div>

        {priorityOrder.length === 0 ? (
          <div className="empty-state">No valid priority schedule available yet.</div>
        ) : (
          <div className="chain">
            {priorityOrder.map((id, idx) => (
              <React.Fragment key={id}>
                <span className="chain-node priority mono">{id}</span>
                {idx < priorityOrder.length - 1 && <span className="chain-arrow">→</span>}
              </React.Fragment>
            ))}
          </div>
        )}
      </section>

      <div className="kanban-grid">
        {PRIORITY_GROUPS.map((group) => {
          const groupTasks = tasks
            .filter((t) => t.priority === group.value)
            .sort((a, b) => a.id.localeCompare(b.id));

          return (
            <div key={group.value} className="kanban-col">
              <div className="kanban-col-header">
                <span>{group.title}</span>
                <span className={`badge ${group.badge}`}>{groupTasks.length}</span>
              </div>

              {groupTasks.length === 0 ? (
                <div className="empty-state" style={{ padding: '24px 8px' }}>
                  No {PRIORITY_LABELS[group.value].toLowerCase()} priority tasks
                </div>
              ) : (
                groupTasks.map((task) => {
                  const sched = criticalSchedule?.[task.id];
                  return (
                    <article
                      key={task.id}
                      className={`kanban-card ${sched?.isCritical ? 'critical' : ''}`}
                    >
                      <div className="kanban-card-top">
                        <span className="mono" style={{ fontWeight: 700, fontSize: 12 }}>
                          {task.id}
                        </span>
                        <div className="inline-actions">
                          {sched?.isCritical && <span className="badge badge-critical">Critical</span>}
                          <span className="badge badge-slack">{task.duration}d</span>
                        </div>
                      </div>
                      <h3 className="kanban-card-title">{task.taskName}</h3>
                      <div className="kanban-card-meta">
                        <span>{task.status}</span>
                        {task.dependencies.length > 0 && (
                          <span className="mono">• Deps: {task.dependencies.join(', ')}</span>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
