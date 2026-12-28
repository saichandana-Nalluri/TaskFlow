# TaskFlow Algorithms Module (Member 3)

Pure JavaScript (CommonJS) DSA module with **zero external dependencies**. Member 2's backend can import everything from `algorithms/index.js`.

## Files

- `graphBuilder.js` — Task validation, priority/status normalization, and directed graph builder.
- `topologicalSort.js` — Kahn's Topological Sort ($O(V + E)$), 3-color DFS cycle detection, and `wouldCreateCycle()`.
- `priorityScheduler.js` — Custom binary `MinHeap`, priority-aware scheduling ($O((V + E) \log V)$), and `getReadyTasks()`.
- `criticalPath.js` — Critical Path Method (DP forward/backward pass, $O(V + E)$), slack, optional calendar dates, and graph `nodes`/`edges`.
- `delayAnalysis.js` — Task delay simulation (`analyzeDelay`) and `checkDueDateRisks`.
- `benchmark.js` — Synthetic DAG generator and execution-time benchmark script.
- `bruteForce.js` — Naive/brute-force versions of topological sort, cycle detection, priority scheduling, and critical path (all-paths recursion) plus side-by-side comparison benchmark.
- `index.js` — Single entry point exporting all functions plus the all-in-one `analyzeTasks()` pipeline.
- `test.js` — Automated test suite (uses Node's built-in `assert`).

## Input Task Format

```json
{
  "id": "T101",
  "taskName": "Assess affected area",
  "description": "Survey damage and access routes",
  "duration": 2,
  "priority": 1,
  "status": "Pending",
  "startDate": "2026-01-01",
  "dueDate": "2026-01-04",
  "dependencies": []
}
```

- `priority` accepts `1`/`2`/`3` or `"High"`/`"Medium"`/`"Low"` (defaults to `2`).
- `status` accepts `"Pending"`, `"In Progress"`, or `"Completed"` (defaults to `"Pending"`).
- `dependencies` defaults to `[]` and duplicates are automatically removed.
- Extra fields (such as `assignedTeam` or MongoDB `_id`) are preserved.

## Quick Usage (for Member 2 Backend)

```js
const {
  analyzeTasks,
  wouldCreateCycle,
  analyzeDelay,
} = require('./algorithms');

// 1. Before saving a POST/PUT task to MongoDB
const check = wouldCreateCycle(existingTasks, newOrUpdatedTask);
if (!check.valid) {
  return res.status(400).json({ error: check.errors, cycle: check.cycle });
}

// 2. Full schedule, execution order, critical path, ready tasks & risks
const analysis = analyzeTasks(tasks, { projectStartDate: '2026-01-01' });

// 3. Simulate delaying one task by 3 days
const delayReport = analyzeDelay(tasks, 'T102', 3, { projectStartDate: '2026-01-01' });
```

## Key Outputs for Member 1 (Frontend)

From `analyzeTasks(tasks, options)`:
- `executionOrder` / `priorityExecutionOrder` — ordered arrays of task IDs
- `levels` — DAG depth per task ID (for left-to-right dependency graph layout)
- `projectDuration` — minimum total project duration (days)
- `criticalPath` & `criticalTasks` — primary chain and all zero-slack task IDs
- `schedule` / `orderedSchedule` — `earliestStart`, `earliestFinish`, `latestStart`, `latestFinish`, `slack`, `isCritical` (plus `plannedStartDate` / `plannedEndDate` when `projectStartDate` is passed)
- `nodes` & `edges` — graph-ready arrays with `isCritical` flags
- `readyIds` / `readyTasks` & `blockedIds` / `blockedTasks` — Kanban / dashboard helpers
- `atRiskTasks` / `onTrackTasks` — tasks projected to miss or meet `dueDate`

## Run Tests & Benchmarks

```powershell
node algorithms/test.js
node algorithms/benchmark.js
node algorithms/bruteForce.js
```
