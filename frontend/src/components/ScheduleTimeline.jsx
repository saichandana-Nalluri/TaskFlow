import React from 'react';

function addDays(baseIso, days) {
  if (!baseIso) return null;
  const parsed = Date.parse(baseIso);
  if (Number.isNaN(parsed)) return null;
  const d = new Date(parsed);
  const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return new Date(utc + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export default function ScheduleTimeline({
  projectStartDate,
  executionOrder = [],
  priorityOrder = [],
  criticalPath = [],
  projectDuration = 0,
  orderedSchedule = [],
}) {
  const safeDuration = Math.max(projectDuration, 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Execution Orders */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Calculated Execution Orders</h2>
            <p className="card-desc">Live outputs from the three scheduling endpoints on the backend.</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div className="stat-label" style={{ marginBottom: 8 }}>
              Critical Path (DP — Minimum {projectDuration} days)
            </div>
            {criticalPath.length === 0 ? (
              <span className="muted">—</span>
            ) : (
              <div className="chain">
                {criticalPath.map((id, idx) => (
                  <React.Fragment key={id}>
                    <span className="chain-node critical mono">{id}</span>
                    {idx < criticalPath.length - 1 && <span className="chain-arrow">→</span>}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="stat-label" style={{ marginBottom: 8 }}>
              Priority Queue Order (Min-Heap + Kahn&apos;s)
            </div>
            {priorityOrder.length === 0 ? (
              <span className="muted">—</span>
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
          </div>

          <div>
            <div className="stat-label" style={{ marginBottom: 8 }}>
              Topological Order (Kahn&apos;s Algorithm)
            </div>
            {executionOrder.length === 0 ? (
              <span className="muted">—</span>
            ) : (
              <div className="chain">
                {executionOrder.map((id, idx) => (
                  <React.Fragment key={id}>
                    <span className="chain-node mono">{id}</span>
                    {idx < executionOrder.length - 1 && <span className="chain-arrow">→</span>}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Gantt Timeline */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Schedule Timeline (Gantt &amp; Slack)</h2>
            <p className="card-desc">
              Solid bars show earliest execution window (ES → EF). Hatched extensions show available slack up to LF.
            </p>
          </div>
        </div>

        {orderedSchedule.length === 0 ? (
          <div className="empty-state">No schedule to display yet.</div>
        ) : (
          <>
            <div className="gantt-axis">
              <span>Task</span>
              <div className="gantt-ticks mono">
                <span>Day 0</span>
                <span>Day {Math.round(safeDuration / 2)}</span>
                <span>Day {safeDuration}</span>
              </div>
              <span style={{ textAlign: 'right' }}>Window</span>
            </div>

            <div className="gantt-list">
              {orderedSchedule.map((item) => {
                const startPct = (item.earliestStart / safeDuration) * 100;
                const widthPct = Math.max(((item.earliestFinish - item.earliestStart) / safeDuration) * 100, 3);
                const slackLeftPct = (item.earliestFinish / safeDuration) * 100;
                const slackWidthPct = (item.slack / safeDuration) * 100;

                return (
                  <div key={item.id} className="gantt-row">
                    <div className="gantt-label">
                      <strong className="mono">{item.id}</strong>{' '}
                      <span className="muted">{item.taskName}</span>
                    </div>
                    <div className="gantt-track" title={`ES: ${item.earliestStart}d, EF: ${item.earliestFinish}d, Slack: ${item.slack}d`}>
                      {item.slack > 0 && (
                        <div
                          className="gantt-slack-bar"
                          style={{ left: `${slackLeftPct}%`, width: `${slackWidthPct}%` }}
                        />
                      )}
                      <div
                        className={`gantt-bar ${item.isCritical ? 'critical' : ''}`}
                        style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                      >
                        {item.duration}d
                      </div>
                    </div>
                    <div className="mono muted" style={{ textAlign: 'right', fontSize: 12 }}>
                      D{item.earliestStart}–D{item.earliestFinish}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* CPM Table */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Critical Path Timing Table (CPM)</h2>
            <p className="card-desc">Forward and backward pass values returned by Dynamic Programming.</p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Dur.</th>
                <th>ES</th>
                <th>EF</th>
                <th>LS</th>
                <th>LF</th>
                <th>Slack</th>
                <th>Planned Dates</th>
                <th>Path</th>
              </tr>
            </thead>
            <tbody>
              {orderedSchedule.map((item) => {
                const startDate = addDays(projectStartDate, item.earliestStart);
                const endDate = addDays(projectStartDate, item.earliestFinish);

                return (
                  <tr key={item.id} className={item.isCritical ? 'row-critical' : ''}>
                    <td>
                      <strong className="mono">{item.id}</strong> — {item.taskName}
                    </td>
                    <td className="mono">{item.duration}d</td>
                    <td className="mono">{item.earliestStart}</td>
                    <td className="mono">{item.earliestFinish}</td>
                    <td className="mono">{item.latestStart}</td>
                    <td className="mono">{item.latestFinish}</td>
                    <td className="mono">{item.slack}d</td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {startDate && endDate ? `${startDate} → ${endDate}` : '—'}
                    </td>
                    <td>
                      {item.isCritical ? (
                        <span className="badge badge-critical">Critical</span>
                      ) : (
                        <span className="badge badge-slack">Flexible</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
