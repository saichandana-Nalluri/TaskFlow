/**
 * Pure ES-module Naive (Brute-Force) vs Optimal algorithms for browser-side
 * interactive comparison and benchmarking inside the TaskFlow frontend.
 *
 * Mirrors the exact logic in algorithms/bruteForce.js and the optimal modules.
 */

function normalizePriority(priority) {
  if (priority === undefined || priority === null || priority === '') return 2;
  if (priority === 1 || priority === 2 || priority === 3) return priority;
  const key = String(priority).trim().toLowerCase();
  if (key === '1' || key === 'high') return 1;
  if (key === '2' || key === 'medium') return 2;
  if (key === '3' || key === 'low') return 3;
  return 2;
}

function compareTasks(a, b) {
  if (a.priority !== b.priority) return a.priority - b.priority;
  const dueA = a.dueDate ? Date.parse(a.dueDate) : NaN;
  const dueB = b.dueDate ? Date.parse(b.dueDate) : NaN;
  const hasA = !Number.isNaN(dueA);
  const hasB = !Number.isNaN(dueB);
  if (hasA && hasB && dueA !== dueB) return dueA - dueB;
  if (hasA && !hasB) return -1;
  if (!hasA && hasB) return 1;
  if (a.duration !== b.duration) return a.duration - b.duration;
  return a.id.localeCompare(b.id);
}

class MinHeap {
  constructor(compareFn) {
    this.compare = compareFn;
    this.heap = [];
  }
  isEmpty() {
    return this.heap.length === 0;
  }
  push(value) {
    this.heap.push(value);
    let i = this.heap.length - 1;
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (this.compare(this.heap[i], this.heap[p]) >= 0) break;
      [this.heap[i], this.heap[p]] = [this.heap[p], this.heap[i]];
      i = p;
    }
  }
  pop() {
    if (this.heap.length === 0) return null;
    const min = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      let i = 0;
      const len = this.heap.length;
      while (true) {
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        let smallest = i;
        if (l < len && this.compare(this.heap[l], this.heap[smallest]) < 0) smallest = l;
        if (r < len && this.compare(this.heap[r], this.heap[smallest]) < 0) smallest = r;
        if (smallest === i) break;
        [this.heap[i], this.heap[smallest]] = [this.heap[smallest], this.heap[i]];
        i = smallest;
      }
    }
    return min;
  }
}

function buildGraph(tasks) {
  const errors = [];
  const taskMap = new Map();
  const adjList = new Map();
  const reverseAdjList = new Map();
  const inDegree = new Map();

  for (const raw of tasks) {
    const id = String(raw.id || '').trim();
    if (!id) {
      errors.push('Task is missing ID.');
      continue;
    }
    if (taskMap.has(id)) {
      errors.push(`Duplicate task ID "${id}".`);
      continue;
    }
    const deps = Array.isArray(raw.dependencies) ? [...new Set(raw.dependencies)] : [];
    taskMap.set(id, {
      ...raw,
      id,
      duration: Number(raw.duration) || 0,
      priority: normalizePriority(raw.priority),
      dependencies: deps,
    });
    adjList.set(id, []);
    reverseAdjList.set(id, []);
    inDegree.set(id, 0);
  }

  for (const [id, task] of taskMap.entries()) {
    for (const depId of task.dependencies) {
      if (depId === id) {
        errors.push(`Task "${id}" cannot depend on itself.`);
        continue;
      }
      if (!taskMap.has(depId)) {
        errors.push(`Task "${id}" depends on missing task "${depId}".`);
        continue;
      }
      adjList.get(depId).push(id);
      reverseAdjList.get(id).push(depId);
      inDegree.set(id, inDegree.get(id) + 1);
    }
  }

  return { valid: errors.length === 0, errors, taskMap, adjList, reverseAdjList, inDegree };
}

function measure(fn) {
  const start = performance.now();
  const result = fn();
  const ms = Math.round((performance.now() - start) * 1000) / 1000;
  return { ms, result };
}

// --- NAIVE / BRUTE-FORCE ---

function naiveTopologicalSort(graph) {
  const all = Array.from(graph.taskMap.values());
  const placed = new Set();
  const order = [];
  while (order.length < all.length) {
    let found = false;
    for (const task of all) {
      if (placed.has(task.id)) continue;
      if (task.dependencies.every((d) => placed.has(d))) {
        placed.add(task.id);
        order.push(task.id);
        found = true;
      }
    }
    if (!found) return { valid: false, hasCycle: true, order: [] };
  }
  return { valid: true, hasCycle: false, order };
}

function naiveCycleDetection(graph) {
  const { adjList } = graph;
  for (const startNode of adjList.keys()) {
    const visited = new Set([startNode]);
    const path = [startNode];
    const dfs = (node) => {
      for (const next of adjList.get(node) || []) {
        if (next === startNode) return [...path, startNode];
        if (!visited.has(next)) {
          visited.add(next);
          path.push(next);
          const found = dfs(next);
          if (found) return found;
          path.pop();
        }
      }
      return null;
    };
    const cycle = dfs(startNode);
    if (cycle) return { hasCycle: true, cycle };
  }
  return { hasCycle: false, cycle: [] };
}

function naivePrioritySchedule(graph) {
  const all = Array.from(graph.taskMap.values());
  const scheduled = new Set();
  const order = [];
  while (order.length < all.length) {
    const ready = all.filter(
      (t) => !scheduled.has(t.id) && t.dependencies.every((d) => scheduled.has(d))
    );
    if (ready.length === 0) return { valid: false, hasCycle: true, executionOrder: [] };
    ready.sort(compareTasks);
    scheduled.add(ready[0].id);
    order.push(ready[0].id);
  }
  return { valid: true, hasCycle: false, executionOrder: order };
}

function naiveCriticalPath(graph, maxPaths = 200000) {
  const { taskMap, adjList, inDegree } = graph;
  if (taskMap.size === 0) {
    return { valid: true, projectDuration: 0, criticalPath: [], pathsExplored: 0, truncated: false };
  }
  let bestDuration = -1;
  let bestPath = [];
  let pathsExplored = 0;
  let truncated = false;

  const dfs = (id, dur, path) => {
    if (truncated) return;
    const total = dur + taskMap.get(id).duration;
    const neighbors = adjList.get(id) || [];
    if (neighbors.length === 0) {
      pathsExplored += 1;
      if (total > bestDuration) {
        bestDuration = total;
        bestPath = [...path];
      }
      if (pathsExplored >= maxPaths) truncated = true;
      return;
    }
    for (const next of neighbors) {
      path.push(next);
      dfs(next, total, path);
      path.pop();
    }
  };

  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) dfs(id, 0, [id]);
  }
  return {
    valid: true,
    projectDuration: bestDuration,
    criticalPath: bestPath,
    pathsExplored,
    truncated,
  };
}

// --- OPTIMAL ---

function optimalCycleDetection(graph) {
  const { adjList } = graph;
  const state = new Map();
  const stack = [];
  const stackIdx = new Map();
  for (const n of adjList.keys()) state.set(n, 0);

  const dfs = (node) => {
    state.set(node, 1);
    stackIdx.set(node, stack.length);
    stack.push(node);
    for (const next of adjList.get(node) || []) {
      if (state.get(next) === 1) return [...stack.slice(stackIdx.get(next)), next];
      if (state.get(next) === 0) {
        const found = dfs(next);
        if (found) return found;
      }
    }
    stack.pop();
    stackIdx.delete(node);
    state.set(node, 2);
    return null;
  };

  for (const n of adjList.keys()) {
    if (state.get(n) === 0) {
      const cycle = dfs(n);
      if (cycle) return { hasCycle: true, cycle };
    }
  }
  return { hasCycle: false, cycle: [] };
}

function optimalTopologicalSort(graph) {
  const remaining = new Map(graph.inDegree);
  const queue = [];
  for (const [id, deg] of remaining.entries()) {
    if (deg === 0) queue.push(id);
  }
  const order = [];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    order.push(cur);
    for (const next of graph.adjList.get(cur) || []) {
      const deg = remaining.get(next) - 1;
      remaining.set(next, deg);
      if (deg === 0) queue.push(next);
    }
  }
  if (order.length !== graph.taskMap.size) {
    return { valid: false, hasCycle: true, order: [] };
  }
  return { valid: true, hasCycle: false, order };
}

function optimalPrioritySchedule(graph) {
  const remaining = new Map(graph.inDegree);
  const pq = new MinHeap(compareTasks);
  for (const [id, deg] of remaining.entries()) {
    if (deg === 0) pq.push(graph.taskMap.get(id));
  }
  const order = [];
  while (!pq.isEmpty()) {
    const cur = pq.pop();
    order.push(cur.id);
    for (const next of graph.adjList.get(cur.id) || []) {
      const deg = remaining.get(next) - 1;
      remaining.set(next, deg);
      if (deg === 0) pq.push(graph.taskMap.get(next));
    }
  }
  if (order.length !== graph.taskMap.size) {
    return { valid: false, hasCycle: true, executionOrder: [] };
  }
  return { valid: true, hasCycle: false, executionOrder: order };
}

function optimalCriticalPath(graph) {
  const topo = optimalTopologicalSort(graph);
  if (!topo.valid) return { valid: false, hasCycle: true, projectDuration: 0, criticalPath: [] };
  const { order } = topo;
  if (order.length === 0) return { valid: true, projectDuration: 0, criticalPath: [] };

  const es = {};
  const ef = {};
  let projectDuration = 0;
  for (const id of order) {
    let start = 0;
    for (const dep of graph.reverseAdjList.get(id) || []) {
      if (ef[dep] > start) start = ef[dep];
    }
    es[id] = start;
    ef[id] = start + graph.taskMap.get(id).duration;
    if (ef[id] > projectDuration) projectDuration = ef[id];
  }

  const lf = {};
  const ls = {};
  const criticalSet = new Set();
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const id = order[i];
    const deps = graph.adjList.get(id) || [];
    let end = projectDuration;
    if (deps.length > 0) {
      end = Math.min(...deps.map((n) => ls[n]));
    }
    lf[id] = end;
    ls[id] = end - graph.taskMap.get(id).duration;
    if (Math.abs(ls[id] - es[id]) < 1e-9) {
      criticalSet.add(id);
    }
  }

  const path = [];
  const startNode = order.find((id) => criticalSet.has(id) && es[id] === 0);
  if (startNode) {
    let cur = startNode;
    path.push(cur);
    while (ef[cur] < projectDuration) {
      const next = (graph.adjList.get(cur) || []).find(
        (n) => criticalSet.has(n) && Math.abs(es[n] - ef[cur]) < 1e-9
      );
      if (!next) break;
      path.push(next);
      cur = next;
    }
  }

  return { valid: true, projectDuration, criticalPath: path };
}

export function generateDiamondChain(layers) {
  const tasks = [{ id: 'START', taskName: 'Start', duration: 1, priority: 1, dependencies: [] }];
  let prev = ['START'];
  for (let l = 1; l <= layers; l += 1) {
    const a = `L${l}A`;
    const b = `L${l}B`;
    tasks.push({ id: a, taskName: `Layer ${l} A`, duration: l % 2 === 0 ? 3 : 2, priority: 1, dependencies: [...prev] });
    tasks.push({ id: b, taskName: `Layer ${l} B`, duration: l % 2 === 0 ? 2 : 4, priority: 2, dependencies: [...prev] });
    prev = [a, b];
  }
  tasks.push({ id: 'END', taskName: 'End', duration: 1, priority: 1, dependencies: [...prev] });
  return tasks;
}

export function runNaiveVsOptimal(tasks) {
  const graph = buildGraph(tasks);
  if (!graph.valid) {
    return { valid: false, errors: graph.errors, hasCycle: false };
  }

  const naiveCycle = measure(() => naiveCycleDetection(graph));
  const optimalCycle = measure(() => optimalCycleDetection(graph));
  const hasCycle = optimalCycle.result.hasCycle;

  if (hasCycle) {
    return {
      valid: true,
      hasCycle: true,
      taskCount: graph.taskMap.size,
      naive: {
        cycle: naiveCycle.result.cycle,
        cycleMs: naiveCycle.ms,
      },
      optimal: {
        cycle: optimalCycle.result.cycle,
        cycleMs: optimalCycle.ms,
      },
    };
  }

  const naiveTopo = measure(() => naiveTopologicalSort(graph));
  const optimalTopo = measure(() => optimalTopologicalSort(graph));
  const naivePrio = measure(() => naivePrioritySchedule(graph));
  const optimalPrio = measure(() => optimalPrioritySchedule(graph));
  const naiveCpm = measure(() => naiveCriticalPath(graph));
  const optimalCpm = measure(() => optimalCriticalPath(graph));

  return {
    valid: true,
    hasCycle: false,
    taskCount: graph.taskMap.size,
    naive: {
      topologicalOrder: naiveTopo.result.order,
      topoMs: naiveTopo.ms,
      priorityOrder: naivePrio.result.executionOrder,
      prioMs: naivePrio.ms,
      cycleMs: naiveCycle.ms,
      projectDuration: naiveCpm.result.projectDuration,
      criticalPath: naiveCpm.result.criticalPath,
      pathsExplored: naiveCpm.result.pathsExplored,
      truncated: naiveCpm.result.truncated,
      cpmMs: naiveCpm.ms,
    },
    optimal: {
      topologicalOrder: optimalTopo.result.order,
      topoMs: optimalTopo.ms,
      priorityOrder: optimalPrio.result.executionOrder,
      prioMs: optimalPrio.ms,
      cycleMs: optimalCycle.ms,
      projectDuration: optimalCpm.result.projectDuration,
      criticalPath: optimalCpm.result.criticalPath,
      cpmMs: optimalCpm.ms,
    },
    matches: {
      priorityExact:
        JSON.stringify(naivePrio.result.executionOrder) ===
        JSON.stringify(optimalPrio.result.executionOrder),
      durationExact: naiveCpm.result.projectDuration === optimalCpm.result.projectDuration,
      criticalPathExact:
        JSON.stringify(naiveCpm.result.criticalPath) ===
        JSON.stringify(optimalCpm.result.criticalPath),
    },
  };
}
