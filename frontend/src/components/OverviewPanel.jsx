import React from 'react';
import { PRIORITY_LABELS } from '../data/sampleProjects';

export default function OverviewPanel({
  project,
  tasks,
  cpmResult,
  orderResult,
  priorityResult,
  onNavigate,
}) {
  const total = tasks.length;
  const pending = tasks.filter((t) => t.status === 'Pending').length;
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const highPriority = tasks.filter((t) => t.priority === 1).length;
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const hasValidCpm = Boolean(cpmResult?.valid);
  const statusMap = new Map(tasks.map((t) => [t.id, t.status]));
  const urgentTasks = tasks
    .filter((t) => t.status !== 'Completed' && (t.priority === 1 || cpmResult?.schedule?.[t.id]?.isCritical))
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));

  const readyCount = tasks.filter(
    (t) =>
      t.status === 'Pending' && t.dependencies.every((depId) => statusMap.get(depId) === 'Completed')
  ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Operational KPIs */}
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value cyan">{total}</div>
          <div className="stat-meta">{project.location || 'Relief Operation'}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-value">{pending}</div>
          <div className="stat-meta">{readyCount} unblocked &amp; ready</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value warning">{inProgress}</div>
          <div className="stat-meta">Active field operations</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{completed}</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="stat-meta">{progressPct}% overall progress</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">High Priority</div>
          <div className="stat-value critical">{highPriority}</div>
          <div className="stat-meta">Priority level 1 tasks</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Min. Duration</div>
          <div className="stat-value">{hasValidCpm ? `${cpmResult.projectDuration}d` : '—'}</div>
          <div className="stat-meta">
            {hasValidCpm ? `${cpmResult.criticalTasks?.length || 0} critical tasks` : 'Awaiting valid DAG'}
          </div>
        </div>
      </section>

      {/* Alerts & Live Schedule Snapshot */}
      <div className="equal-col">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Urgent Tasks &amp; Operational Alerts</h2>
              <p className="card-desc">Unfinished high-priority or zero-slack critical tasks.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('tasks')}>
              Manage Tasks
            </button>
          </div>

          {cpmResult?.hasCycle ? (
            <div className="banner error">
              <div>
                <strong>Dependency Cycle Alert:</strong> Scheduling blocked until resolved.
                <div className="mono" style={{ marginTop: 6 }}>
                  {(cpmResult.cycle || []).join(' → ')}
                </div>
              </div>
            </div>
          ) : urgentTasks.length === 0 ? (
            <div className="empty-state">No urgent unfinished tasks right now.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Slack</th>
                  </tr>
                </thead>
                <tbody>
                  {urgentTasks.slice(0, 6).map((task) => {
                    const sched = cpmResult?.schedule?.[task.id];
                    return (
                      <tr key={task.id} className={sched?.isCritical ? 'row-critical' : ''}>
                        <td>
                          <strong className="mono">{task.id}</strong> — {task.taskName}
                        </td>
                        <td>
                          <span className={`badge ${task.priority === 1 ? 'badge-high' : task.priority === 3 ? 'badge-low' : 'badge-medium'}`}>
                            {PRIORITY_LABELS[task.priority] || 'Medium'}
                          </span>
                        </td>
                        <td>{task.status}</td>
                        <td className="mono">{sched ? `${sched.slack}d` : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Backend Schedule Snapshot</h2>
              <p className="card-desc">Latest results returned directly by the Express API.</p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('critical-path')}>
              Open Critical Path
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div className="stat-label" style={{ marginBottom: 6 }}>
                Critical Path Chain
              </div>
              {hasValidCpm && cpmResult.criticalPath?.length ? (
                <div className="chain">
                  {cpmResult.criticalPath.map((id, i) => (
                    <React.Fragment key={id}>
                      <span className="chain-node critical mono">{id}</span>
                      {i < cpmResult.criticalPath.length - 1 && <span className="chain-arrow">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <span className="muted">—</span>
              )}
            </div>

            <div>
              <div className="stat-label" style={{ marginBottom: 6 }}>
                Priority Queue Order
              </div>
              {priorityResult?.valid && priorityResult.executionOrder?.length ? (
                <div className="chain">
                  {priorityResult.executionOrder.map((id, i) => (
                    <React.Fragment key={id}>
                      <span className="chain-node priority mono">{id}</span>
                      {i < priorityResult.executionOrder.length - 1 && <span className="chain-arrow">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <span className="muted">—</span>
              )}
            </div>

            <div>
              <div className="stat-label" style={{ marginBottom: 6 }}>
                Topological Order
              </div>
              {orderResult?.valid && orderResult.order?.length ? (
                <div className="chain">
                  {orderResult.order.map((id, i) => (
                    <React.Fragment key={id}>
                      <span className="chain-node mono">{id}</span>
                      {i < orderResult.order.length - 1 && <span className="chain-arrow">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <span className="muted">—</span>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
