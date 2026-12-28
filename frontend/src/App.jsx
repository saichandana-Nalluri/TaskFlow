import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  API_BASE_URL,
  checkHealth,
  fetchCriticalPath,
  fetchExecutionOrder,
  fetchPriorityOrder,
} from './services/api';
import { SAMPLE_PROJECTS } from './data/sampleProjects';
import ProjectHeaderForm from './components/ProjectHeaderForm';
import TaskForm from './components/TaskForm';
import TaskTable from './components/TaskTable';
import KanbanBoard from './components/KanbanBoard';
import DependencyGraph from './components/DependencyGraph';
import ScheduleTimeline from './components/ScheduleTimeline';
import DelaySimulator from './components/DelaySimulator';
import NaiveVsOptimalTab from './components/NaiveVsOptimalTab';

const STORAGE_KEY = 'taskflow_frontend_state_v1';

const TABS = [
  { id: 'tasks', label: 'Tasks & Forms' },
  { id: 'kanban', label: 'Kanban Board' },
  { id: 'graph', label: 'Dependency Graph' },
  { id: 'schedule', label: 'Schedule & Delay' },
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

  const starter = SAMPLE_PROJECTS.rescueStarter;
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
  const [tasks, setTasks] = useState(initial.tasks);
  const [activeTab, setActiveTab] = useState('tasks');
  const [editingTask, setEditingTask] = useState(null);

  const [backendStatus, setBackendStatus] = useState('checking'); // checking | up | down
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState('');
  const [analysisErrors, setAnalysisErrors] = useState([]);

  const [orderResult, setOrderResult] = useState(null);
  const [priorityResult, setPriorityResult] = useState(null);
  const [cpmResult, setCpmResult] = useState(null);

  // Persist locally so edits survive page refreshes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ project, tasks }));
    } catch {
      // Ignore storage quota errors
    }
  }, [project, tasks]);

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
        `Cannot reach TaskFlow backend at ${API_BASE_URL}. Start the backend server (from the backend branch: cd backend && npm start) and click Retry.`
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

  const handleLoadPreset = (presetKey) => {
    const preset = SAMPLE_PROJECTS[presetKey];
    if (!preset) return;
    setProject({
      projectName: preset.projectName,
      location: preset.location,
      description: preset.description,
      projectStartDate: preset.projectStartDate,
    });
    setTasks(preset.tasks.map((t) => ({ ...t, dependencies: [...t.dependencies] })));
    setEditingTask(null);
  };

  const handleSaveTask = (taskData, previousId) => {
    if (previousId) {
      setTasks((prev) => prev.map((t) => (t.id === previousId ? taskData : t)));
      setEditingTask(null);
    } else {
      setTasks((prev) => [...prev, taskData]);
    }
  };

  const handleDeleteTask = (taskId) => {
    setTasks((prev) =>
      prev
        .filter((t) => t.id !== taskId)
        .map((t) => ({
          ...t,
          dependencies: t.dependencies.filter((depId) => depId !== taskId),
        }))
    );
    if (editingTask?.id === taskId) {
      setEditingTask(null);
    }
  };

  const handleStatusChange = (taskId, status) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
  };

  const handleEditFromAnyView = (task) => {
    setEditingTask(task);
    setActiveTab('tasks');
  };

  // Summary metrics
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const statusMap = new Map(tasks.map((t) => [t.id, t.status]));
  const readyCount = tasks.filter(
    (t) =>
      t.status === 'Pending' && t.dependencies.every((depId) => statusMap.get(depId) === 'Completed')
  ).length;

  const hasValidCpm = Boolean(cpmResult?.valid);
  const criticalCount = hasValidCpm ? cpmResult.criticalTasks?.length || 0 : 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">TF</div>
            <div>
              <h1 className="brand-title">TaskFlow</h1>
              <p className="brand-subtitle">
                Emergency Relief Coordination • {project.projectName}
              </p>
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
        {/* Connection & validation banners */}
        {apiError && (
          <div className="banner error">
            <span>{apiError}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => runAnalysis(tasks)}>
              Retry
            </button>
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

        {/* KPI Dashboard Row */}
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{tasks.length}</div>
            <div className="stat-meta">{project.location || 'No location set'}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Progress</div>
            <div className="stat-value success">{progressPct}%</div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="stat-meta">
              {completedCount} of {tasks.length} completed
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Min. Duration</div>
            <div className="stat-value">{hasValidCpm ? `${cpmResult.projectDuration}d` : '—'}</div>
            <div className="stat-meta">From Critical Path (DP)</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Critical Tasks</div>
            <div className="stat-value critical">{hasValidCpm ? criticalCount : '—'}</div>
            <div className="stat-meta">Zero slack tasks</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Ready to Start</div>
            <div className="stat-value">{readyCount}</div>
            <div className="stat-meta">Unblocked Pending tasks</div>
          </div>
        </section>

        {/* Tabs */}
        <nav className="tabs-bar" aria-label="Views">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Tab content */}
        {activeTab === 'tasks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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

        {activeTab === 'kanban' && (
          <KanbanBoard
            tasks={tasks}
            criticalSchedule={hasValidCpm ? cpmResult.schedule : null}
            onStatusChange={handleStatusChange}
            onEdit={handleEditFromAnyView}
          />
        )}

        {activeTab === 'graph' && (
          <DependencyGraph
            nodes={hasValidCpm ? cpmResult.nodes : []}
            edges={hasValidCpm ? cpmResult.edges : []}
            hasCycle={Boolean(cpmResult?.hasCycle)}
            cycle={cpmResult?.cycle || []}
          />
        )}

        {activeTab === 'schedule' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <ScheduleTimeline
              projectStartDate={project.projectStartDate}
              executionOrder={orderResult?.valid ? orderResult.order : []}
              priorityOrder={priorityResult?.valid ? priorityResult.executionOrder : []}
              criticalPath={hasValidCpm ? cpmResult.criticalPath : []}
              projectDuration={hasValidCpm ? cpmResult.projectDuration : 0}
              orderedSchedule={hasValidCpm ? cpmResult.orderedSchedule : []}
            />
            <DelaySimulator tasks={tasks} disabled={backendStatus !== 'up' || !hasValidCpm} />
          </div>
        )}

        {activeTab === 'compare' && <NaiveVsOptimalTab tasks={tasks} />}
      </main>
    </div>
  );
}
