import React, { useCallback, useEffect, useState } from 'react';
import {
  assignTaskResource,
  createResource,
  deleteResource,
  fetchResourceReadiness,
  fetchResources,
  fetchResourceSummary,
  removeTaskResource,
} from '../services/api';

const EMPTY_RESOURCE = {
  id: '',
  name: '',
  category: 'Food',
  quantity: '50',
  unit: 'kits',
  location: '',
  status: 'Available',
};

export default function ResourceReadinessPanel({ tasks, backendUp }) {
  const [resources, setResources] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY_RESOURCE);

  const [selectedTaskId, setSelectedTaskId] = useState(tasks[0]?.id || '');
  const [assignResourceId, setAssignResourceId] = useState('');
  const [requiredQty, setRequiredQty] = useState('10');
  const [readiness, setReadiness] = useState(null);
  const [readinessMessage, setReadinessMessage] = useState('');

  const loadResources = useCallback(async () => {
    if (!backendUp) return;
    setLoading(true);
    setError('');
    try {
      const [listRes, sumRes] = await Promise.all([fetchResources(), fetchResourceSummary()]);
      if (listRes.ok) {
        const list = listRes.data?.resources || [];
        setResources(list);
        if (!assignResourceId && list.length > 0) {
          setAssignResourceId(list[0].id);
        }
      } else {
        setError(listRes.data?.error || 'Could not load resources from backend.');
      }
      if (sumRes.ok) {
        setSummary(sumRes.data?.summary || null);
      }
    } catch {
      setError('Resource API endpoints unavailable (requires latest backend with SQLite).');
    } finally {
      setLoading(false);
    }
  }, [backendUp, assignResourceId]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  useEffect(() => {
    if (!tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(tasks[0]?.id || '');
    }
  }, [tasks, selectedTaskId]);

  const handleCreateResource = async (event) => {
    event.preventDefault();
    const qty = Number(form.quantity);
    if (!form.id.trim() || !form.name.trim() || !form.unit.trim() || !Number.isFinite(qty) || qty < 0) {
      setError('Provide Resource ID, Name, Unit, and a non-negative quantity.');
      return;
    }

    setError('');
    try {
      const res = await createResource({
        ...form,
        id: form.id.trim(),
        name: form.name.trim(),
        unit: form.unit.trim(),
        quantity: qty,
      });
      if (!res.ok) {
        setError(res.data?.error || 'Failed to create resource.');
        return;
      }
      setForm(EMPTY_RESOURCE);
      loadResources();
    } catch {
      setError('Network error while creating resource.');
    }
  };

  const handleDeleteResource = async (id) => {
    try {
      const res = await deleteResource(id);
      if (!res.ok) {
        setError(res.data?.error || 'Failed to delete resource.');
        return;
      }
      loadResources();
    } catch {
      setError('Network error while deleting resource.');
    }
  };

  const handleCheckReadiness = async (targetTaskId = selectedTaskId) => {
    if (!targetTaskId) return;
    setReadinessMessage('');
    try {
      const res = await fetchResourceReadiness(targetTaskId);
      if (res.ok && res.data?.readiness) {
        setReadiness(res.data.readiness);
      } else {
        setReadiness(null);
        setReadinessMessage(
          res.data?.error ||
            'Task not found in backend SQLite DB. (Frontend tasks are saved in localStorage unless stored via /api/tasks.)'
        );
      }
    } catch {
      setReadiness(null);
      setReadinessMessage('Could not reach /api/resource-readiness.');
    }
  };

  const handleAssign = async (event) => {
    event.preventDefault();
    const qty = Number(requiredQty);
    if (!selectedTaskId || !assignResourceId || !Number.isFinite(qty) || qty <= 0) {
      setReadinessMessage('Select a task, a resource, and a positive required quantity.');
      return;
    }
    setReadinessMessage('');
    try {
      const res = await assignTaskResource(selectedTaskId, assignResourceId, qty);
      if (!res.ok) {
        setReadinessMessage(res.data?.error || 'Could not assign resource to task.');
        return;
      }
      handleCheckReadiness(selectedTaskId);
    } catch {
      setReadinessMessage('Network error while assigning resource.');
    }
  };

  const handleRemoveAssignment = async (taskId, resourceId) => {
    try {
      await removeTaskResource(taskId, resourceId);
      handleCheckReadiness(taskId);
    } catch {
      setReadinessMessage('Network error while removing assignment.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="banner info">
        <div>
          <strong>Live Backend Resource APIs:</strong> Wired to Member 2&apos;s SQLite endpoints (
          <code>/api/resources</code>, <code>/api/task-resources</code>,{' '}
          <code>/api/resource-readiness/:taskId</code>). Note: <em>INTEGRATION.md</em> labels resource readiness
          as future/limited—if your running backend predates the SQLite commit, these calls will show a clear
          status notice.
        </div>
      </div>

      {!backendUp && (
        <div className="banner warning">
          Backend is offline. Start the Express server on port 5001 to manage resources and check live readiness.
        </div>
      )}

      {error && <div className="banner error">{error}</div>}

      {summary && (
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Resources</div>
            <div className="stat-value cyan">{summary.totalResources}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Available</div>
            <div className="stat-value success">{summary.available}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Unavailable</div>
            <div className="stat-value warning">{summary.unavailable}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Low Stock (≤ 10)</div>
            <div className="stat-value critical">{summary.lowStockCount}</div>
          </div>
        </section>
      )}

      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Add Resource</h2>
              <p className="card-desc">Saved via <code>POST /api/resources</code>.</p>
            </div>
          </div>

          <form className="form-grid" onSubmit={handleCreateResource}>
            <div className="form-row">
              <div className="field">
                <label htmlFor="resId">Resource ID</label>
                <input
                  id="resId"
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  placeholder="R101"
                />
              </div>
              <div className="field">
                <label htmlFor="resCategory">Category</label>
                <select
                  id="resCategory"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="Food">Food</option>
                  <option value="Water">Water</option>
                  <option value="Medical">Medical</option>
                  <option value="Shelter">Shelter</option>
                  <option value="Transport">Transport</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="resName">Resource Name</label>
              <input
                id="resName"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dry Food Kits"
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="resQty">Quantity</label>
                <input
                  id="resQty"
                  type="number"
                  min="0"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="resUnit">Unit</label>
                <input
                  id="resUnit"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  placeholder="kits, liters, tents"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="resLocation">Location</label>
                <input
                  id="resLocation"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Depot A"
                />
              </div>
              <div className="field">
                <label htmlFor="resStatus">Status</label>
                <select
                  id="resStatus"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="Available">Available</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Unavailable">Unavailable</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={!backendUp}>
              Save Resource
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Resource Inventory ({resources.length})</h2>
              <p className="card-desc">Live records from SQLite.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadResources} disabled={!backendUp || loading}>
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          {resources.length === 0 ? (
            <div className="empty-state">No resources stored yet. Add one on the left.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID / Name</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {resources.map((res) => (
                    <tr key={res.id}>
                      <td>
                        <strong className="mono">{res.id}</strong> — {res.name}
                      </td>
                      <td>{res.category}</td>
                      <td className="mono">
                        {res.quantity} {res.unit}
                      </td>
                      <td>{res.location || '—'}</td>
                      <td>
                        <span
                          className={`badge ${
                            res.quantity <= 10
                              ? 'badge-high'
                              : res.status === 'Available'
                                ? 'badge-low'
                                : 'badge-medium'
                          }`}
                        >
                          {res.quantity <= 10 ? 'Low Stock' : res.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteResource(res.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Task-Resource Assignment & Readiness Check */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Task Resource Readiness Check</h2>
            <p className="card-desc">
              Assign resources to a task stored in SQLite and verify shortages via{' '}
              <code>GET /api/resource-readiness/:taskId</code>.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAssign}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
            alignItems: 'end',
            marginBottom: 16,
          }}
        >
          <div className="field">
            <label htmlFor="rdTask">Task ID</label>
            <select
              id="rdTask"
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
            >
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} — {t.taskName}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rdRes">Resource</label>
            <select
              id="rdRes"
              value={assignResourceId}
              onChange={(e) => setAssignResourceId(e.target.value)}
            >
              <option value="">Select resource…</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} — {r.name} ({r.quantity} {r.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rdQty">Required Qty</label>
            <input
              id="rdQty"
              type="number"
              min="1"
              value={requiredQty}
              onChange={(e) => setRequiredQty(e.target.value)}
            />
          </div>
          <div className="inline-actions">
            <button type="submit" className="btn btn-primary" disabled={!backendUp}>
              Assign
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!backendUp || !selectedTaskId}
              onClick={() => handleCheckReadiness()}
            >
              Check Readiness
            </button>
          </div>
        </form>

        {readinessMessage && <div className="banner warning">{readinessMessage}</div>}

        {readiness && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className={`banner ${readiness.ready ? 'success' : 'error'}`}>
              <div>
                <strong className="mono">{readiness.taskId}</strong> ({readiness.taskName}) is{' '}
                <strong>{readiness.ready ? 'READY — all resources sufficient' : 'NOT READY — resource shortage detected'}</strong>
              </div>
            </div>

            {readiness.resources.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Resource</th>
                      <th>Required</th>
                      <th>Available</th>
                      <th>Shortage</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {readiness.resources.map((r) => (
                      <tr key={r.resourceId}>
                        <td>
                          <strong className="mono">{r.resourceId}</strong> — {r.name}
                        </td>
                        <td className="mono">
                          {r.requiredQuantity} {r.unit}
                        </td>
                        <td className="mono">
                          {r.availableQuantity} {r.unit}
                        </td>
                        <td className="mono">
                          {r.shortage} {r.unit}
                        </td>
                        <td>
                          <span className={`badge ${r.ready ? 'badge-low' : 'badge-high'}`}>
                            {r.ready ? 'Ready' : 'Shortage'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemoveAssignment(readiness.taskId, r.resourceId)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
