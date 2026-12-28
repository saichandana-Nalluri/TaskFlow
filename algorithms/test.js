/**
 * Automated Test Suite for TaskFlow (RescueFlow) Algorithms Module
 *
 * Run with:
 *   node algorithms/test.js
 */

const assert = require('assert');
const {
  analyzeTasks,
  buildGraph,
  normalizePriority,
  normalizeStatus,
  topologicalSort,
  wouldCreateCycle,
  MinHeap,
  scheduleByPriority,
  getReadyTasks,
  calculateCriticalPath,
  analyzeDelay,
  checkDueDateRisks,
  generateRandomDag,
  bruteForceTopologicalSort,
  bruteForceCycleDetection,
  bruteForcePrioritySchedule,
  bruteForceCriticalPath,
  generateDiamondChain,
} = require('./index');

let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const sampleTasks = () => [
  {
    id: 'T101',
    taskName: 'Assess affected area',
    description: 'Survey damage and access routes',
    duration: 2,
    priority: 'High',
    status: 'Completed',
    startDate: '2026-01-01',
    dueDate: '2026-01-04',
    dependencies: [],
  },
  {
    id: 'T102',
    taskName: 'Arrange food supplies',
    description: 'Collect and pack food kits',
    duration: 3,
    priority: 1,
    status: 'Pending',
    startDate: '2026-01-03',
    dueDate: '2026-01-08',
    dependencies: ['T101'],
  },
  {
    id: 'T103',
    taskName: 'Prepare temporary shelters',
    description: 'Set up tents and sanitation',
    duration: 4,
    priority: 'Medium',
    status: 'Pending',
    startDate: '2026-01-03',
    dueDate: '2026-01-08',
    dependencies: ['T101'],
  },
  {
    id: 'T104',
    taskName: 'Distribute relief materials',
    description: 'Deliver food and kits to shelters',
    duration: 2,
    priority: 'High',
    status: 'Pending',
    startDate: '2026-01-07',
    dueDate: '2026-01-07',
    dependencies: ['T102', 'T103'],
  },
];

// 1. Normalization & Graph Builder
test('normalizePriority handles numbers, strings, default, and invalid input', () => {
  assert.strictEqual(normalizePriority(1), 1);
  assert.strictEqual(normalizePriority('high'), 1);
  assert.strictEqual(normalizePriority('Medium'), 2);
  assert.strictEqual(normalizePriority('LOW'), 3);
  assert.strictEqual(normalizePriority(undefined), 2);
  assert.strictEqual(normalizePriority('urgent'), null);
  assert.strictEqual(normalizePriority(5), null);
});

test('normalizeStatus handles valid values, default, and invalid input', () => {
  assert.strictEqual(normalizeStatus('pending'), 'Pending');
  assert.strictEqual(normalizeStatus('In Progress'), 'In Progress');
  assert.strictEqual(normalizeStatus('COMPLETED'), 'Completed');
  assert.strictEqual(normalizeStatus(undefined), 'Pending');
  assert.strictEqual(normalizeStatus('Cancelled'), null);
});

test('buildGraph validates sample tasks and deduplicates repeated dependencies', () => {
  const tasks = sampleTasks();
  tasks[3].dependencies.push('T102');
  const g = buildGraph(tasks);
  assert.strictEqual(g.valid, true);
  assert.strictEqual(g.errors.length, 0);
  assert.strictEqual(g.inDegree.get('T104'), 2);
  assert.strictEqual(g.edges.length, 4);
});

test('buildGraph catches non-array, duplicate IDs, self-loops, missing deps, bad duration', () => {
  assert.strictEqual(buildGraph(null).valid, false);

  const dup = buildGraph([
    { id: 'A', duration: 1, dependencies: [] },
    { id: 'A', duration: 2, dependencies: [] },
  ]);
  assert.strictEqual(dup.valid, false);
  assert.ok(dup.errors.some((e) => e.includes('Duplicate')));

  const invalid = buildGraph([
    { id: 'A', duration: 1, dependencies: ['A', 'MISSING'] },
    { id: 'B', duration: -3, dependencies: [] },
  ]);
  assert.strictEqual(invalid.valid, false);
  assert.ok(invalid.errors.some((e) => e.includes('itself')));
  assert.ok(invalid.errors.some((e) => e.includes('MISSING')));
  assert.ok(invalid.errors.some((e) => e.includes('duration')));
});

// 2. Topological Sort & Cycle Detection
test('topologicalSort returns valid order and DAG levels', () => {
  const res = topologicalSort(sampleTasks());
  assert.strictEqual(res.valid, true);
  assert.strictEqual(res.hasCycle, false);
  assert.deepStrictEqual(res.order, ['T101', 'T102', 'T103', 'T104']);
  assert.deepStrictEqual(res.levels, { T101: 0, T102: 1, T103: 1, T104: 2 });
});

test('topologicalSort handles empty list', () => {
  const res = topologicalSort([]);
  assert.strictEqual(res.valid, true);
  assert.deepStrictEqual(res.order, []);
});

test('topologicalSort detects cycles and returns exact cycle path', () => {
  const res = topologicalSort([
    { id: 'A', duration: 1, dependencies: ['C'] },
    { id: 'B', duration: 1, dependencies: ['A'] },
    { id: 'C', duration: 1, dependencies: ['B'] },
  ]);
  assert.strictEqual(res.valid, false);
  assert.strictEqual(res.hasCycle, true);
  assert.strictEqual(res.cycle[0], res.cycle[res.cycle.length - 1]);
  assert.strictEqual(res.cycle.length, 4);
});

test('wouldCreateCycle catches cycle introduced by editing an existing task', () => {
  const tasks = sampleTasks();
  const bad = wouldCreateCycle(tasks, { ...tasks[0], dependencies: ['T104'] });
  assert.strictEqual(bad.valid, false);
  assert.strictEqual(bad.hasCycle, true);

  const ok = wouldCreateCycle(tasks, {
    id: 'T105',
    taskName: 'Final report',
    duration: 1,
    priority: 3,
    dependencies: ['T104'],
  });
  assert.strictEqual(ok.valid, true);
  assert.strictEqual(ok.hasCycle, false);
});

// 3. Priority Scheduler & MinHeap
test('MinHeap pops elements in ascending order', () => {
  const heap = new MinHeap((a, b) => a - b);
  [7, 2, 9, 1, 5, 3].forEach((n) => heap.push(n));
  const out = [];
  while (!heap.isEmpty()) out.push(heap.pop());
  assert.deepStrictEqual(out, [1, 2, 3, 5, 7, 9]);
});

test('scheduleByPriority respects priority and tie-breakers', () => {
  const res = scheduleByPriority([
    { id: 'T1', duration: 1, priority: 2, dependencies: [] },
    { id: 'T2', duration: 4, priority: 1, dueDate: '2026-02-10', dependencies: [] },
    { id: 'T3', duration: 2, priority: 1, dueDate: '2026-02-05', dependencies: [] },
  ]);
  assert.strictEqual(res.valid, true);
  assert.deepStrictEqual(res.executionOrder, ['T3', 'T2', 'T1']);
});

test('getReadyTasks returns unblocked Pending tasks ordered by priority', () => {
  const tasks = sampleTasks();
  // Swap order to verify priority sorting
  const res = getReadyTasks([tasks[0], tasks[2], tasks[1], tasks[3]]);
  assert.strictEqual(res.valid, true);
  assert.deepStrictEqual(res.readyIds, ['T102', 'T103']);
  assert.deepStrictEqual(res.blockedIds, ['T104']);
});

// 4. Critical Path Method
test('calculateCriticalPath computes exact timings, slack, dates, and critical edges', () => {
  const res = calculateCriticalPath(sampleTasks(), { projectStartDate: '2026-01-01' });
  assert.strictEqual(res.valid, true);
  assert.strictEqual(res.projectDuration, 8);
  assert.deepStrictEqual(res.criticalPath, ['T101', 'T103', 'T104']);
  assert.deepStrictEqual(res.criticalTasks, ['T101', 'T103', 'T104']);
  assert.strictEqual(res.schedule.T102.slack, 1);
  assert.strictEqual(res.schedule.T102.plannedStartDate, '2026-01-03');
  assert.strictEqual(res.schedule.T102.plannedEndDate, '2026-01-06');
  assert.strictEqual(res.edges.filter((e) => e.isCritical).length, 2);
});

test('calculateCriticalPath handles parallel equal-length critical paths and zero duration milestones', () => {
  const res = calculateCriticalPath([
    { id: 'S', duration: 0, dependencies: [] },
    { id: 'A', duration: 2.5, dependencies: ['S'] },
    { id: 'B', duration: 2.5, dependencies: ['S'] },
    { id: 'E', duration: 0, dependencies: ['A', 'B'] },
  ]);
  assert.strictEqual(res.valid, true);
  assert.strictEqual(res.projectDuration, 2.5);
  assert.deepStrictEqual(res.criticalTasks, ['S', 'A', 'B', 'E']);
});

// 5. Delay Analysis & Risk Check
test('analyzeDelay handles delay within slack and exceeding slack without mutating input', () => {
  const tasks = sampleTasks();
  const originalT102Duration = tasks[1].duration;

  const within = analyzeDelay(tasks, 'T102', 1);
  assert.strictEqual(within.valid, true);
  assert.strictEqual(within.absorbableBySlack, true);
  assert.strictEqual(within.projectDelayDays, 0);

  const exceeding = analyzeDelay(tasks, 'T102', 3);
  assert.strictEqual(exceeding.valid, true);
  assert.strictEqual(exceeding.absorbableBySlack, false);
  assert.strictEqual(exceeding.projectDelayDays, 2);
  assert.deepStrictEqual(exceeding.newCriticalPath, ['T101', 'T102', 'T104']);
  assert.strictEqual(tasks[1].duration, originalT102Duration);

  assert.strictEqual(analyzeDelay(tasks, 'UNKNOWN', 2).valid, false);
  assert.strictEqual(analyzeDelay(tasks, 'T102', -1).valid, false);
});

test('checkDueDateRisks flags tasks projected to finish after dueDate', () => {
  const risks = checkDueDateRisks(sampleTasks());
  assert.strictEqual(risks.valid, true);
  assert.strictEqual(risks.projectStartDate, '2026-01-01');
  assert.strictEqual(risks.atRiskTasks.length, 1);
  assert.strictEqual(risks.atRiskTasks[0].id, 'T104');
  assert.strictEqual(risks.atRiskTasks[0].daysLate, 2);
});

// 6. All-in-one analyzeTasks & synthetic DAG sanity check
test('analyzeTasks returns complete combined output for frontend and backend', () => {
  const res = analyzeTasks(sampleTasks(), { projectStartDate: '2026-01-01' });
  assert.strictEqual(res.valid, true);
  assert.strictEqual(res.projectDuration, 8);
  assert.deepStrictEqual(res.criticalPath, ['T101', 'T103', 'T104']);
  assert.deepStrictEqual(res.priorityExecutionOrder, ['T101', 'T102', 'T103', 'T104']);
  assert.deepStrictEqual(res.readyIds, ['T102', 'T103']);
  assert.strictEqual(res.atRiskTasks[0].id, 'T104');
});

test('generateRandomDag always creates valid acyclic graphs', () => {
  const dag = generateRandomDag(100, 3, 99);
  const res = topologicalSort(dag);
  assert.strictEqual(res.valid, true);
  assert.strictEqual(res.order.length, 100);
});

// 7. Brute-force vs Optimal equivalence tests
test('bruteForce algorithms match optimal outputs on sample and cyclic graphs', () => {
  const tasks = sampleTasks();

  const bfTopo = bruteForceTopologicalSort(tasks);
  assert.strictEqual(bfTopo.valid, true);
  assert.strictEqual(bfTopo.order.length, 4);
  assert.ok(bfTopo.order.indexOf('T101') < bfTopo.order.indexOf('T102'));
  assert.ok(bfTopo.order.indexOf('T101') < bfTopo.order.indexOf('T103'));
  assert.ok(bfTopo.order.indexOf('T102') < bfTopo.order.indexOf('T104'));
  assert.ok(bfTopo.order.indexOf('T103') < bfTopo.order.indexOf('T104'));

  const bfPrio = bruteForcePrioritySchedule(tasks);
  const optPrio = scheduleByPriority(tasks);
  assert.deepStrictEqual(bfPrio.executionOrder, optPrio.executionOrder);

  const bfCpm = bruteForceCriticalPath(tasks);
  const optCpm = calculateCriticalPath(tasks);
  assert.strictEqual(bfCpm.projectDuration, optCpm.projectDuration);
  assert.deepStrictEqual(bfCpm.criticalPath, optCpm.criticalPath);

  const diamond = generateDiamondChain(5);
  const bfDiamond = bruteForceCriticalPath(diamond);
  const optDiamond = calculateCriticalPath(diamond);
  assert.strictEqual(bfDiamond.pathsExplored, 32);
  assert.strictEqual(bfDiamond.projectDuration, optDiamond.projectDuration);

  const cyclic = [
    { id: 'A', duration: 1, dependencies: ['C'] },
    { id: 'B', duration: 1, dependencies: ['A'] },
    { id: 'C', duration: 1, dependencies: ['B'] },
  ];
  assert.strictEqual(bruteForceCycleDetection(cyclic).hasCycle, true);
  assert.strictEqual(bruteForceTopologicalSort(cyclic).hasCycle, true);
  assert.strictEqual(bruteForcePrioritySchedule(cyclic).hasCycle, true);
  assert.strictEqual(bruteForceCriticalPath(cyclic).hasCycle, true);
});

console.log(`\nAll ${passed} tests passed.`);
