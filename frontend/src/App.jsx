import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  API_BASE_URL,
  checkHealth,
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
  fetchCriticalPath,
  fetchExecutionOrder,
  fetchPriorityOrder,
} from './services/api';
import { SAMPLE_PROJECTS } from './data/sampleProjects';
import OverviewPanel from './components/OverviewPanel';
import ProjectHeaderForm from './components/ProjectHeaderForm';
import TaskForm from './components/TaskForm';
import TaskTable from './components/TaskTable';
import KanbanBoard from './components/KanbanBoard';
import DependencyGraph from './components/DependencyGraph';
import ScheduleTimeline from './components/ScheduleTimeline';
import PriorityPanel from './components/PriorityPanel';
import DelaySimulator from './components/DelaySimulator';
import ResourceReadinessPanel from './components/ResourceReadinessPanel';
import NaiveVsOptimalTab from './components/NaiveVsOptimalTab';

const STORAGE_KEY = 'taskflow_frontend_state_v2';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'execution', label: 'Execution Schedule' },
  { id: 'critical-path', label: 'Critical Path' },
  { id: 'priority', label: 'Priority Queue' },
  { id: 'delay', label: 'Delay Analysis' },
  { id: 'resources', label: 'Resource Readiness' },
  { id: 'compare', label: 'Naive vs Optimal' },
];

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.project && Array.isArray(parsed?.tasks)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }

  const starter = SAMPLE_PROJECTS.integrationDemo;
  return {
    project: {
      projectName: starter.projectName,
      location: starter.location,
      description: starter.description,
      projectStartDate: starter.projectStartDate,
    },
    tasks: starter.tasks,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
const [project, setProject] = useState(initial.project);
const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [backendStatus, setBackendStatus] = useState('checking'); // checking | up | down
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'info'|'success'|'warning'|'error', text: string }
  const [previewMode, setPreviewMode] = useState(false);
  const [analysisErrors, setAnalysisErrors] = useState([]);

  const [orderResult, setOrderResult] = useState(null);
  const [priorityResult, setPriorityResult] = useState(null);
  const [cpmResult, setCpmResult] = useState(null);

  const loadTasksFromBackend = useCallback(async () => {
    try {
      const res = await fetchTasks();
      if (res.ok && res.data?.valid) {
        setTasks(res.data.tasks || []);
        setPreviewMode(false);
        setBackendStatus('up');
        return true;
      }
      setNotice({
        type: 'error',
        text: res.data?.error || 'Could not load tasks from backend.',
      });
      return false;
    } catch {
      setBackendStatus('down');
      setApiError(
        `Cannot reach TaskFlow backend at ${API_BASE_URL}. Start the backend server (cd backend && npm start) and click Retry.`
      );
      return false;
    }
  }, []);

  useEffect(() => {
    loadTasksFromBackend();
  }, [loadTasksFromBackend]);
  const verifyHealth = useCallback(async () => {
    setBackendStatus('checking');
    try {
      const res = await checkHealth();
      setBackendStatus(res.ok && res.data?.status === 'UP' ? 'up' : 'down');
    } catch {
      setBackendStatus('down');
    }
  }, []);

  const runAnalysis = useCallback(async (taskList) => {
    setAnalyzing(true);
    setApiError('');

    try {
      const [orderRes, cpmRes, prioRes] = await Promise.all([
        fetchExecutionOrder(taskList),
        fetchCriticalPath(taskList),
        fetchPriorityOrder(taskList),
      ]);

      setBackendStatus('up');
      setOrderResult(orderRes.data);
      setCpmResult(cpmRes.data);
      setPriorityResult(prioRes.data);

      if (!cpmRes.ok || !cpmRes.data?.valid) {
        setAnalysisErrors(cpmRes.data?.errors || ['Invalid task configuration.']);
      } else {
        setAnalysisErrors([]);
      }
    } catch {
      setBackendStatus('down');
      setApiError(
        `Cannot reach TaskFlow backend at ${API_BASE_URL}. Start the backend server (cd backend && npm start) and click Retry.`
      );
      setOrderResult(null);
      setCpmResult(null);
      setPriorityResult(null);
      setAnalysisErrors([]);
    } finally {
      setAnalyzing(false);
    }
  }, []);

  useEffect(() => {
    verifyHealth();
  }, [verifyHealth]);

  useEffect(() => {
    runAnalysis(tasks);
  }, [tasks, runAnalysis]);

  const handleNavigate = (tabId) => {
    setActiveTab(tabId);
    setMobileNavOpen(false);
  };

  const handleLoadPreset = async (presetKey) => {
    const preset = SAMPLE_PROJECTS[presetKey];
    if (!preset) return;

    setProject({
      projectName: preset.projectName,
      location: preset.location,
      description: preset.description,
      projectStartDate: preset.projectStartDate,
    });
    setEditingTask(null);

    // Cycle Demo intentionally contains a circular dependency, so preview it in memory
    // rather than persisting invalid data into SQLite.
    if (presetKey === 'cyclicDemo' || backendStatus !== 'up') {
      setTasks(preset.tasks.map((t) => ({ ...t, dependencies: [...t.dependencies] })));
      setPreviewMode(true);
      setNotice({
        type: 'warning',
        text:
          presetKey === 'cyclicDemo'
            ? 'Previewing Cycle Demo in memory to demonstrate HTTP 409 circular dependency detection. Backend SQLite blocks saving circular dependencies.'
            : 'Backend is offline — preset loaded in temporary preview mode.',
      });
      return;
    }

    setAnalyzing(true);
    setNotice(null);
    try {
      const existingRes = await fetchTasks();
      const existingTasks = existingRes.ok && existingRes.data?.valid ? existingRes.data.tasks || [] : [];

      for (const existing of existingTasks) {
        await deleteTask(existing.id);
      }

      const createdTasks = [];
      for (const task of preset.tasks) {
        const res = await createTask(task);
        if (!res.ok) {
          setNotice({
            type: 'error',
            text: (res.data?.errors || [res.data?.error || `Failed to create ${task.id}.`]).join(' '),
          });
          await loadTasksFromBackend();
          return;
        }
        createdTasks.push({ ...task, ...res.data.task });
      }

      setTasks(createdTasks);
      setPreviewMode(false);
      setNotice({
        type: 'success',
        text: `Loaded "${preset.projectName}" (${createdTasks.length} tasks) into SQLite.`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: 'Network error while saving preset to backend.',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveTask = async (taskData, previousId) => {
    setNotice(null);

    if (previewMode) {
      setTasks((prev) =>
        previousId ? prev.map((t) => (t.id === previousId ? taskData : t)) : [...prev, taskData]
      );
      setEditingTask(null);
      return;
    }

    try {
      const res = previousId
        ? await updateTask(previousId, taskData)
        : await createTask(taskData);

      if (!res.ok) {
        setNotice({
          type: 'error',
          text: res.data?.errors?.join(' ') || res.data?.error || 'Could not save task.',
        });
        return;
      }

      const savedTask = { ...taskData, ...res.data.task };
      setTasks((prev) =>
        previousId
          ? prev.map((t) => (t.id === previousId ? savedTask : t))
          : [...prev, savedTask]
      );
      setEditingTask(null);
      setNotice({
        type: 'success',
        text: previousId ? `Updated task ${savedTask.id} in SQLite.` : `Saved task ${savedTask.id} to SQLite.`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Network error while saving task.' });
    }
  };

  const handleDeleteTask = async (taskId) => {
    setNotice(null);

    if (previewMode) {
      setTasks((prev) =>
        prev
          .filter((t) => t.id !== taskId)
          .map((t) => ({
            ...t,
            dependencies: (t.dependencies || []).filter((depId) => depId !== taskId),
          }))
      );
      if (editingTask?.id === taskId) {
        setEditingTask(null);
      }
      return;
    }

    try {
      const res = await deleteTask(taskId);
      if (!res.ok) {
        setNotice({ type: 'error', text: res.data?.error || 'Could not delete task.' });
        return;
      }

      await loadTasksFromBackend();
      if (editingTask?.id === taskId) {
        setEditingTask(null);
      }
      setNotice({
        type: 'success',
        text: `Deleted task ${taskId} and cleaned up any dependent references in SQLite.`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Network error while deleting task.' });
    }
  };

  const handleStatusChange = async (taskId, status) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    setNotice(null);

    if (previewMode) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
      return;
    }

    try {
      const res = await updateTask(taskId, { ...task, status });
      if (!res.ok) {
        setNotice({
          type: 'error',
          text: res.data?.errors?.join(' ') || res.data?.error || 'Could not update task status.',
        });
        return;
      }

      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
    } catch {
      setNotice({ type: 'error', text: 'Network error while updating task status.' });
    }
  };

  const handleEditFromAnyView = (task) => {
    setEditingTask(task);
    handleNavigate('tasks');
  };

  const hasValidCpm = Boolean(cpmResult?.valid);
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const navCounts = {
    tasks: tasks.length,
    'critical-path': hasValidCpm ? cpmResult.criticalTasks?.length || 0 : undefined,
    priority: tasks.filter((t) => t.priority === 1).length,
  };

  return (
    <div className="app-layout">
      <div
        className={`mobile-backdrop ${mobileNavOpen ? 'open' : ''}`}
        onClick={() => setMobileNavOpen(false)}
      />

      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">TF</div>
          <div>
            <h1 className="brand-title">TaskFlow</h1>
            <p className="brand-subtitle">Emergency Operations</p>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => handleNavigate(item.id)}
            >
              <span>{item.label}</span>
              {navCounts[item.id] !== undefined && (
                <span className="nav-badge">{navCounts[item.id]}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>
            <strong>API:</strong> <span className="mono">{API_BASE_URL}</span>
          </div>
          <div>
            {previewMode
              ? 'Preview mode active (in-memory only).'
              : 'Tasks persisted in backend SQLite database.'}
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="topbar-left">
              <button
                type="button"
                className="menu-toggle"
                onClick={() => setMobileNavOpen((open) => !open)}
                aria-label="Toggle navigation menu"
              >
                ☰
              </button>
              <div>
                <h2 className="page-title">{currentNav.label}</h2>
                <div className="page-meta">
                  {project.projectName} • {project.location || 'No location set'}
                </div>
              </div>
            </div>

            <div className="topbar-actions">
              <span
                className={`status-pill ${
                  backendStatus === 'up' ? 'up' : backendStatus === 'down' ? 'down' : ''
                }`}
              >
                <span className="status-dot" />
                {backendStatus === 'up'
                  ? 'Backend Connected'
                  : backendStatus === 'down'
                    ? 'Backend Offline'
                    : 'Checking API…'}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => runAnalysis(tasks)}
                disabled={analyzing}
              >
                {analyzing ? 'Syncing…' : 'Refresh Analysis'}
              </button>
            </div>
          </div>
        </header>

        <main className="main-content">
          {apiError && (
            <div className="banner error">
              <span>{apiError}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={async () => {
                  const ok = await loadTasksFromBackend();
                  if (ok) runAnalysis(tasks);
                }}
              >
                Retry
              </button>
            </div>
          )}

          {notice && (
            <div className={`banner ${notice.type}`}>
              <span>{notice.text}</span>
              <div className="inline-actions">
                {previewMode && backendStatus === 'up' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={loadTasksFromBackend}
                  >
                    Return to SQLite Tasks
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setNotice(null)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {!apiError && analysisErrors.length > 0 && (
            <div className="banner error">
              <div>
                <strong>
                  {cpmResult?.hasCycle
                    ? 'Circular Dependency Detected (HTTP 409):'
                    : 'Task Validation Error (HTTP 400):'}
                </strong>
                <ul>
                  {analysisErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewPanel
              project={project}
              tasks={tasks}
              cpmResult={cpmResult}
              orderResult={orderResult}
              priorityResult={priorityResult}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'tasks' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="banner info">
                <div>
                  Task creation, edits, and deletions persist in the{' '}
                  <strong>backend SQLite database</strong> (with cycle and dependency validation before
                  saving). Every scheduling calculation is computed live by the backend algorithms.
                </div>
              </div>
              <ProjectHeaderForm
                project={project}
                onChange={setProject}
                onLoadPreset={handleLoadPreset}
              />
              <div className="two-col">
                <TaskForm
                  tasks={tasks}
                  editingTask={editingTask}
                  onSave={handleSaveTask}
                  onCancelEdit={() => setEditingTask(null)}
                />
                <TaskTable
                  tasks={tasks}
                  criticalSchedule={hasValidCpm ? cpmResult.schedule : null}
                  onEdit={setEditingTask}
                  onDelete={handleDeleteTask}
                  onStatusChange={handleStatusChange}
                />
              </div>
            </div>
          )}

          {activeTab === 'execution' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <section className="card">
                <div className="card-header">
                  <div>
                    <h2 className="card-title">Valid Execution Order (Topological Sort)</h2>
                    <p className="card-desc">
                      Returned directly by <code>POST /api/schedule/order</code>.
                    </p>
                  </div>
                </div>
                {orderResult?.valid && orderResult.order?.length > 0 ? (
                  <div className="chain">
                    {orderResult.order.map((id, idx) => (
                      <React.Fragment key={id}>
                        <span className="chain-node mono">{id}</span>
                        {idx < orderResult.order.length - 1 && <span className="chain-arrow">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">No valid execution order available yet.</div>
                )}
              </section>

              <KanbanBoard
                tasks={tasks}
                criticalSchedule={hasValidCpm ? cpmResult.schedule : null}
                onStatusChange={handleStatusChange}
                onEdit={handleEditFromAnyView}
              />
            </div>
          )}

          {activeTab === 'critical-path' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <DependencyGraph
                nodes={hasValidCpm ? cpmResult.nodes : []}
                edges={hasValidCpm ? cpmResult.edges : []}
                hasCycle={Boolean(cpmResult?.hasCycle)}
                cycle={cpmResult?.cycle || []}
              />
              <ScheduleTimeline
                projectStartDate={project.projectStartDate}
                executionOrder={orderResult?.valid ? orderResult.order : []}
                priorityOrder={priorityResult?.valid ? priorityResult.executionOrder : []}
                criticalPath={hasValidCpm ? cpmResult.criticalPath : []}
                projectDuration={hasValidCpm ? cpmResult.projectDuration : 0}
                orderedSchedule={hasValidCpm ? cpmResult.orderedSchedule : []}
              />
            </div>
          )}

          {activeTab === 'priority' && (
            <PriorityPanel
              tasks={tasks}
              priorityOrder={priorityResult?.valid ? priorityResult.executionOrder : []}
              criticalSchedule={hasValidCpm ? cpmResult.schedule : null}
            />
          )}

          {activeTab === 'delay' && (
            <DelaySimulator tasks={tasks} disabled={backendStatus !== 'up' || !hasValidCpm} />
          )}

          {activeTab === 'resources' && (
            <ResourceReadinessPanel tasks={tasks} backendUp={backendStatus === 'up'} />
          )}

          {activeTab === 'compare' && <NaiveVsOptimalTab tasks={tasks} />}
        </main>
      </div>
    </div>
  );
}
