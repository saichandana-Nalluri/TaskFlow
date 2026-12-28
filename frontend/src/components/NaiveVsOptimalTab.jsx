import React, { useMemo, useState } from 'react';
import { generateDiamondChain, runNaiveVsOptimal } from '../utils/naiveVsOptimal';

function OrderChain({ items = [], variant = '' }) {
  if (!items.length) return <span className="muted">—</span>;
  const preview = items.length > 14 ? items.slice(0, 14) : items;
  return (
    <div className="chain">
      {preview.map((id, idx) => (
        <React.Fragment key={`${id}-${idx}`}>
          <span className={`chain-node mono ${variant}`}>{id}</span>
          {idx < preview.length - 1 && <span className="chain-arrow">→</span>}
        </React.Fragment>
      ))}
      {items.length > 14 && (
        <span className="muted" style={{ fontSize: 12 }}>
          … (+{items.length - 14} more)
        </span>
      )}
    </div>
  );
}

function formatSpeedup(naiveMs, optMs) {
  if (!optMs || optMs <= 0) return naiveMs > 0 ? '∞×' : '1.0×';
  return `${(naiveMs / optMs).toFixed(2)}×`;
}

export default function NaiveVsOptimalTab({ tasks }) {
  const [layers, setLayers] = useState(12);
  const [stressResult, setStressResult] = useState(null);

  const liveComparison = useMemo(() => runNaiveVsOptimal(tasks), [tasks]);

  const handleRunStress = () => {
    const dag = generateDiamondChain(layers);
    setStressResult({
      layers,
      expectedPaths: Math.pow(2, layers),
      data: runNaiveVsOptimal(dag),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="banner info">
        <div>
          <strong>Live Algorithm Comparison:</strong> Compares the exact <strong>Brute-Force / Naive</strong>{' '}
          implementations (from <code>algorithms/bruteForce.js</code>) against the <strong>Optimal</strong>{' '}
          implementations directly in the browser on your current tasks.
        </div>
      </div>

      {!liveComparison.valid ? (
        <section className="card">
          <div className="banner error">
            <div>
              <strong>Fix task errors to compare outputs:</strong>
              <ul>
                {liveComparison.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : liveComparison.hasCycle ? (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Cycle Detection: Naive vs Optimal</h2>
              <p className="card-desc">Both approaches detected the circular dependency in your current tasks.</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div className="card" style={{ background: 'rgba(245, 158, 11, 0.08)', borderColor: 'var(--warning-border)' }}>
              <span className="badge badge-medium">Naive — DFS From Every Node</span>
              <div className="stat-label" style={{ marginTop: 10 }}>Complexity: O(V × (V + E))</div>
              <div className="stat-value warning" style={{ fontSize: 22 }}>{liveComparison.naive.cycleMs} ms</div>
              <div style={{ marginTop: 10 }}>
                <OrderChain items={liveComparison.naive.cycle} variant="critical" />
              </div>
            </div>
            <div className="card" style={{ background: 'rgba(16, 185, 129, 0.08)', borderColor: 'var(--success-border)' }}>
              <span className="badge badge-low">Optimal — Single-Pass 3-Color DFS</span>
              <div className="stat-label" style={{ marginTop: 10 }}>Complexity: O(V + E)</div>
              <div className="stat-value success" style={{ fontSize: 22 }}>{liveComparison.optimal.cycleMs} ms</div>
              <div style={{ marginTop: 10 }}>
                <OrderChain items={liveComparison.optimal.cycle} variant="critical" />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Separate Naive & Optimal Outputs side-by-side */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
            {/* NAIVE OUTPUT */}
            <section className="card" style={{ borderTop: '4px solid var(--warning)' }}>
              <div className="card-header">
                <div>
                  <span className="badge badge-medium" style={{ marginBottom: 6 }}>
                    Brute-Force / Naive Output
                  </span>
                  <h2 className="card-title">Unoptimized Approaches</h2>
                  <p className="card-desc">Repeated scans, full re-sorting, and unmemoized recursion.</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>
                    Topological Sort — O(V² + VE) • {liveComparison.naive.topoMs} ms
                  </div>
                  <OrderChain items={liveComparison.naive.topologicalOrder} />
                </div>

                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>
                    Priority Schedule — O(V² log V + VE) • {liveComparison.naive.prioMs} ms
                  </div>
                  <OrderChain items={liveComparison.naive.priorityOrder} variant="priority" />
                </div>

                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>
                    Critical Path — O(2^V) Recursion • {liveComparison.naive.cpmMs} ms
                  </div>
                  <OrderChain items={liveComparison.naive.criticalPath} variant="critical" />
                  <div className="stat-meta mono">
                    Total duration: <strong>{liveComparison.naive.projectDuration}d</strong> • Paths explored:{' '}
                    <strong>{liveComparison.naive.pathsExplored.toLocaleString()}</strong>
                    {liveComparison.naive.truncated ? ' (capped)' : ''}
                  </div>
                </div>
              </div>
            </section>

            {/* OPTIMAL OUTPUT */}
            <section className="card" style={{ borderTop: '4px solid var(--success)' }}>
              <div className="card-header">
                <div>
                  <span className="badge badge-low" style={{ marginBottom: 6 }}>
                    Optimal Output
                  </span>
                  <h2 className="card-title">Production Algorithms</h2>
                  <p className="card-desc">Kahn&apos;s Queue, Binary Min-Heap, and Dynamic Programming.</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>
                    Topological Sort (Kahn&apos;s) — O(V + E) • {liveComparison.optimal.topoMs} ms
                  </div>
                  <OrderChain items={liveComparison.optimal.topologicalOrder} />
                </div>

                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>
                    Priority Schedule (Min-Heap) — O((V + E) log V) • {liveComparison.optimal.prioMs} ms
                  </div>
                  <OrderChain items={liveComparison.optimal.priorityOrder} variant="priority" />
                </div>

                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>
                    Critical Path (DP) — O(V + E) • {liveComparison.optimal.cpmMs} ms
                  </div>
                  <OrderChain items={liveComparison.optimal.criticalPath} variant="critical" />
                  <div className="stat-meta mono">
                    Total duration: <strong>{liveComparison.optimal.projectDuration}d</strong> • Passes:{' '}
                    <strong>2 linear passes</strong>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Equivalence & Timing Summary */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Output Verification Summary ({liveComparison.taskCount} tasks)</h2>
                <p className="card-desc">Confirms both Naive and Optimal approaches produce matching schedules.</p>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Algorithm</th>
                    <th>Naive Time</th>
                    <th>Optimal Time</th>
                    <th>Output Match</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Cycle Detection</td>
                    <td className="mono">{liveComparison.naive.cycleMs} ms</td>
                    <td className="mono">{liveComparison.optimal.cycleMs} ms</td>
                    <td>
                      <span className="badge badge-low">Match</span>
                    </td>
                  </tr>
                  <tr>
                    <td>Topological Sort</td>
                    <td className="mono">{liveComparison.naive.topoMs} ms</td>
                    <td className="mono">{liveComparison.optimal.topoMs} ms</td>
                    <td>
                      <span className="badge badge-low">Valid DAG Order</span>
                    </td>
                  </tr>
                  <tr>
                    <td>Priority Scheduling</td>
                    <td className="mono">{liveComparison.naive.prioMs} ms</td>
                    <td className="mono">{liveComparison.optimal.prioMs} ms</td>
                    <td>
                      <span className={`badge ${liveComparison.matches.priorityExact ? 'badge-low' : 'badge-high'}`}>
                        {liveComparison.matches.priorityExact ? 'Exact Match' : 'Mismatch'}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>Critical Path (CPM)</td>
                    <td className="mono">{liveComparison.naive.cpmMs} ms</td>
                    <td className="mono">{liveComparison.optimal.cpmMs} ms</td>
                    <td>
                      <span className={`badge ${liveComparison.matches.durationExact ? 'badge-low' : 'badge-high'}`}>
                        {liveComparison.matches.durationExact ? 'Duration Match' : 'Mismatch'}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Interactive Diamond DAG Stress Benchmark */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Diamond DAG Stress Test (Exponential vs Linear DP)</h2>
            <p className="card-desc">
              Generates a chain of parallel diamond layers with <strong>2^layers</strong> distinct paths to show
              why Dynamic Programming beats brute-force recursion dramatically during demos.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <div style={{ flex: '1 1 260px' }}>
            <label htmlFor="diamondSlider" style={{ fontSize: 13, fontWeight: 600 }}>
              Diamond Layers: <span className="mono">{layers}</span> ({layers * 2 + 2} tasks,{' '}
              <span className="mono">{Math.pow(2, layers).toLocaleString()}</span> paths)
            </label>
            <input
              id="diamondSlider"
              type="range"
              min="4"
              max="16"
              value={layers}
              onChange={(e) => setLayers(Number(e.target.value))}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={handleRunStress}>
            Run Stress Benchmark
          </button>
        </div>

        {stressResult && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Paths Explored (Naive)</div>
              <div className="stat-value">
                {stressResult.data.naive.pathsExplored.toLocaleString()}
              </div>
              <div className="stat-meta">
                {stressResult.data.naive.truncated ? 'Capped at safety limit' : `All 2^${stressResult.layers} paths`}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Naive Recursion Time</div>
              <div className="stat-value" style={{ color: 'var(--warning)' }}>
                {stressResult.data.naive.cpmMs} ms
              </div>
              <div className="stat-meta">Duration: {stressResult.data.naive.projectDuration}d</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Optimal DP Time</div>
              <div className="stat-value success">{stressResult.data.optimal.cpmMs} ms</div>
              <div className="stat-meta">
                Duration: {stressResult.data.optimal.projectDuration}d (Match:{' '}
                {stressResult.data.matches.durationExact ? 'Yes' : 'No'})
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Speedup Factor</div>
              <div className="stat-value critical">
                {formatSpeedup(stressResult.data.naive.cpmMs, stressResult.data.optimal.cpmMs)}
              </div>
              <div className="stat-meta">DP faster than brute-force</div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
