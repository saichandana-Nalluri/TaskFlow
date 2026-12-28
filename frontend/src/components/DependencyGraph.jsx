import React, { useMemo, useState } from 'react';
import { PRIORITY_LABELS } from '../data/sampleProjects';

const NODE_W = 190;
const NODE_H = 82;
const COL_GAP = 90;
const ROW_GAP = 28;
const PAD_X = 32;
const PAD_Y = 32;

export default function DependencyGraph({ nodes = [], edges = [], hasCycle, cycle = [] }) {
  const [selectedId, setSelectedId] = useState(null);

  const layout = useMemo(() => {
    if (!nodes.length) {
      return { width: 640, height: 220, positioned: new Map(), maxLevel: 0 };
    }

    const columns = new Map();
    let maxLevel = 0;

    for (const node of nodes) {
      const lvl = node.level ?? 0;
      if (lvl > maxLevel) maxLevel = lvl;
      if (!columns.has(lvl)) columns.set(lvl, []);
      columns.get(lvl).push(node);
    }

    let maxRows = 1;
    for (const list of columns.values()) {
      if (list.length > maxRows) maxRows = list.length;
    }

    const height = Math.max(240, PAD_Y * 2 + maxRows * NODE_H + (maxRows - 1) * ROW_GAP);
    const width = Math.max(640, PAD_X * 2 + (maxLevel + 1) * NODE_W + maxLevel * COL_GAP);
    const positioned = new Map();

    for (const [lvl, list] of columns.entries()) {
      const colHeight = list.length * NODE_H + (list.length - 1) * ROW_GAP;
      const startY = (height - colHeight) / 2;
      const x = PAD_X + lvl * (NODE_W + COL_GAP);

      list.forEach((node, idx) => {
        positioned.set(node.id, {
          ...node,
          x,
          y: startY + idx * (NODE_H + ROW_GAP),
        });
      });
    }

    return { width, height, positioned, maxLevel };
  }, [nodes]);

  const selectedNode = selectedId ? layout.positioned.get(selectedId) : null;

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Dependency Graph (DAG)</h2>
          <p className="card-desc">
            Automatically laid out by topological level from the backend CPM response. Click any node to inspect timings.
          </p>
        </div>
      </div>

      {hasCycle ? (
        <div className="banner error">
          <div>
            <strong>Circular dependency detected — graph cannot be scheduled as a DAG:</strong>
            <div className="mono" style={{ marginTop: 6 }}>
              {cycle.join(' → ')}
            </div>
          </div>
        </div>
      ) : nodes.length === 0 ? (
        <div className="empty-state">Add tasks to visualize the dependency graph.</div>
      ) : (
        <>
          <div className="graph-legend">
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: '#dc2626' }} />
              Critical path (0 slack)
            </span>
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: '#94a3b8' }} />
              Standard dependency
            </span>
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: '#059669' }} />
              Completed task
            </span>
          </div>

          <div className="graph-wrap">
            <svg width={layout.width} height={layout.height} role="img" aria-label="Task dependency graph">
              <defs>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
                </marker>
                <marker
                  id="arrow-critical"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
                </marker>
              </defs>

              {/* Edges */}
              {edges.map((edge) => {
                const from = layout.positioned.get(edge.from);
                const to = layout.positioned.get(edge.to);
                if (!from || !to) return null;

                const x1 = from.x + NODE_W;
                const y1 = from.y + NODE_H / 2;
                const x2 = to.x;
                const y2 = to.y + NODE_H / 2;
                const cx = (x1 + x2) / 2;
                const path = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;

                return (
                  <path
                    key={`${edge.from}->${edge.to}`}
                    d={path}
                    fill="none"
                    stroke={edge.isCritical ? '#ef4444' : '#64748b'}
                    strokeWidth={edge.isCritical ? 2.8 : 1.7}
                    markerEnd={edge.isCritical ? 'url(#arrow-critical)' : 'url(#arrow-default)'}
                  />
                );
              })}

              {/* Nodes */}
              {Array.from(layout.positioned.values()).map((node) => {
                const isSelected = selectedId === node.id;
                const isCompleted = node.status === 'Completed';
                const stroke = node.isCritical
                  ? '#ef4444'
                  : isCompleted
                    ? '#10b981'
                    : isSelected
                      ? '#06b6d4'
                      : '#334868';
                const fill = node.isCritical
                  ? '#2a1219'
                  : isCompleted
                    ? '#0e2822'
                    : '#111a2e';

                const shortName =
                  node.taskName.length > 22 ? `${node.taskName.slice(0, 21)}…` : node.taskName;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedId(node.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx="10"
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSelected || node.isCritical ? 2.2 : 1.3}
                    />
                    <text
                      x="12"
                      y="22"
                      fontSize="11.5"
                      fontWeight="700"
                      fill={node.isCritical ? '#fca5a5' : '#67e8f9'}
                      fontFamily="ui-monospace, monospace"
                    >
                      {node.id}
                    </text>
                    <text
                      x={NODE_W - 12}
                      y="22"
                      fontSize="10.5"
                      fontWeight="700"
                      textAnchor="end"
                      fill={node.isCritical ? '#f87171' : '#94a3b8'}
                    >
                      {node.isCritical ? 'CRITICAL' : `Slack ${node.slack}d`}
                    </text>
                    <text x="12" y="43" fontSize="12.5" fontWeight="600" fill="#f1f5f9">
                      {shortName}
                    </text>
                    <text x="12" y="65" fontSize="11" fill="#94a3b8" fontFamily="ui-monospace, monospace">
                      {`${node.duration}d  •  Day ${node.earliestStart}→${node.earliestFinish}`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {selectedNode && (
            <div className="banner info" style={{ marginTop: 14 }}>
              <div>
                <strong className="mono">{selectedNode.id}</strong> — <strong>{selectedNode.taskName}</strong>{' '}
                ({PRIORITY_LABELS[selectedNode.priority] || 'Medium'} priority, {selectedNode.status})
                <div className="mono" style={{ fontSize: 12, marginTop: 4 }}>
                  ES: Day {selectedNode.earliestStart} | EF: Day {selectedNode.earliestFinish} | LS: Day{' '}
                  {selectedNode.latestStart} | LF: Day {selectedNode.latestFinish} | Slack: {selectedNode.slack}d
                  | Level: {selectedNode.level}
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedId(null)}>
                Close
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
