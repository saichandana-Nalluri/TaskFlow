import React, { useEffect, useState } from 'react';
import { fetchDelayImpact } from '../services/api';

export default function DelaySimulator({ tasks, disabled }) {
  const [taskId, setTaskId] = useState(tasks[0]?.id || '');
  const [delayDays, setDelayDays] = useState('2');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!tasks.some((t) => t.id === taskId)) {
      setTaskId(tasks[0]?.id || '');
      setReport(null);
    }
  }, [tasks, taskId]);

  const handleAnalyze = async (event) => {
    event.preventDefault();
    const days = Number(delayDays);
    if (!taskId) {
      setError('Select a task to simulate.');
      return;
    }
    if (!Number.isFinite(days) || days < 0) {
      setError('Delay days must be a non-negative number.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetchDelayImpact(tasks, taskId, days);
      if (res.ok && res.data.valid) {
        setReport(res.data);
      } else {
        setReport(null);
        setError((res.data.errors || ['Could not analyze delay.']).join(' '));
      }
    } catch {
      setReport(null);
      setError('Unable to reach backend API at /api/schedule/delay.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Delay Impact Simulator</h2>
          <p className="card-desc">
            Simulate what happens if a relief task slips by N days via <code>POST /api/schedule/delay</code>.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAnalyze}
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(200px, 2fr) minmax(120px, 1fr) auto',
          gap: 12,
          alignItems: 'end',
          marginBottom: 16,
        }}
      >
        <div className="field">
          <label htmlFor="delayTask">Delayed Task</label>
          <select
            id="delayTask"
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            disabled={disabled || tasks.length === 0}
          >
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.id} — {task.taskName} ({task.duration}d)
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="delayDays">Delay (days)</label>
          <input
            id="delayDays"
            type="number"
            min="0"
            step="0.5"
            value={delayDays}
            onChange={(e) => setDelayDays(e.target.value)}
            disabled={disabled || tasks.length === 0}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={disabled || loading || tasks.length === 0}
        >
          {loading ? 'Analyzing…' : 'Analyze Impact'}
        </button>
      </form>

      {error && <div className="banner error">{error}</div>}

      {report && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className={`banner ${report.exceedsSlack ? 'warning' : 'success'}`}>
            <div>
              {report.exceedsSlack ? (
                <>
                  <strong>Schedule impacted:</strong> Delaying <span className="mono">{report.delayedTaskId}</span> by{' '}
                  <strong>{report.delayDays}d</strong> exceeds its {report.originalSlack}d slack and pushes total
                  project duration from <strong>{report.originalProjectDuration}d</strong> to{' '}
                  <strong>{report.newProjectDuration}d</strong> (+{report.projectDelayDays}d).
                </>
              ) : (
                <>
                  <strong>Absorbed by slack:</strong> Delaying <span className="mono">{report.delayedTaskId}</span> by{' '}
                  <strong>{report.delayDays}d</strong> fits within its {report.originalSlack}d slack. Total project
                  duration remains <strong>{report.originalProjectDuration}d</strong>.
                </>
              )}
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Original Duration</div>
              <div className="stat-value">{report.originalProjectDuration}d</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">New Duration</div>
              <div className={`stat-value ${report.projectDelayDays > 0 ? 'critical' : 'success'}`}>
                {report.newProjectDuration}d
              </div>
              <div className="stat-meta">+{report.projectDelayDays}d project delay</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Critical Path Changed</div>
              <div className="stat-value">{report.criticalPathChanged ? 'Yes' : 'No'}</div>
              <div className="stat-meta mono">
                {report.newCriticalPath.join(' → ') || '—'}
              </div>
            </div>
          </div>

          <div>
            <div className="stat-label" style={{ marginBottom: 8 }}>
              Affected Tasks ({report.affectedTasks.length})
            </div>
            {report.affectedTasks.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                No tasks shifted.
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Old Window</th>
                      <th>New Window</th>
                      <th>Finish Shift</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.affectedTasks.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong className="mono">{item.id}</strong> — {item.taskName}
                        </td>
                        <td className="mono">
                          D{item.oldEarliestStart}–D{item.oldEarliestFinish}
                        </td>
                        <td className="mono">
                          D{item.newEarliestStart}–D{item.newEarliestFinish}
                        </td>
                        <td className="mono">+{item.finishShiftDays}d</td>
                        <td>
                          <div className="inline-actions">
                            {item.isDelayedTask && <span className="badge badge-medium">Delayed</span>}
                            {item.becameCritical && (
                              <span className="badge badge-critical">Became Critical</span>
                            )}
                            {!item.isDelayedTask && !item.becameCritical && (
                              <span className="badge badge-slack">Shifted</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
