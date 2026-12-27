/**
 * Priority Queue Scheduler (Min-Heap) for TaskFlow (RescueFlow)
 *
 * Uses a custom binary Min-Heap with Kahn's Algorithm (O((V + E) log V))
 * to determine the best execution order when multiple tasks are ready at once.
 *
 * Priority ordering:
 *   1. Lowest priority number first (1 = High, 2 = Medium, 3 = Low)
 *   2. Earliest valid dueDate first (if both tasks have one)
 *   3. Shorter duration first
 *   4. Lexicographical task ID (deterministic tie-breaker)
 *
 * Also exports getReadyTasks() for Member 1's dashboard/Kanban board to list
 * Pending tasks whose dependencies are all Completed.
 */

const { buildGraph } = require('./graphBuilder');
const { findCycle } = require('./topologicalSort');

/**
 * Generic binary Min-Heap priority queue.
 */
class MinHeap {
  constructor(compareFn) {
    this.compare = compareFn;
    this.heap = [];
  }

  get size() {
    return this.heap.length;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  push(value) {
    this.heap.push(value);
    this._siftUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) {
      return null;
    }
    const min = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._siftDown(0);
    }
    return min;
  }

  _siftUp(index) {
    let i = index;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.compare(this.heap[i], this.heap[parent]) >= 0) {
        break;
      }
      [this.heap[i], this.heap[parent]] = [this.heap[parent], this.heap[i]];
      i = parent;
    }
  }

  _siftDown(index) {
    let i = index;
    const len = this.heap.length;

    while (true) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      let smallest = i;

      if (left < len && this.compare(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < len && this.compare(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right;
      }
      if (smallest === i) {
        break;
      }
      [this.heap[i], this.heap[smallest]] = [this.heap[smallest], this.heap[i]];
      i = smallest;
    }
  }
}

function parseTimestamp(dateValue) {
  if (!dateValue) {
    return null;
  }
  const time = Date.parse(dateValue);
  return Number.isNaN(time) ? null : time;
}

/**
 * Comparator for prioritizing tasks inside the Min-Heap.
 *
 * @param {Object} a
 * @param {Object} b
 * @returns {number}
 */
function compareTasks(a, b) {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }

  const dueA = parseTimestamp(a.dueDate);
  const dueB = parseTimestamp(b.dueDate);
  if (dueA !== null && dueB !== null && dueA !== dueB) {
    return dueA - dueB;
  }
  if (dueA !== null && dueB === null) {
    return -1;
  }
  if (dueA === null && dueB !== null) {
    return 1;
  }

  if (a.duration !== b.duration) {
    return a.duration - b.duration;
  }

  return a.id.localeCompare(b.id);
}

/**
 * Computes a priority-aware valid execution order using Kahn's Algorithm + Min-Heap.
 *
 * @param {Array<Object>|Object} input - Task array or graph object from buildGraph()
 * @returns {{
 *   valid: boolean,
 *   hasCycle: boolean,
 *   cycle: string[],
 *   executionOrder: string[],
 *   scheduledTasks: Object[],
 *   errors: string[]
 * }}
 */
function scheduleByPriority(input) {
  const graph = Array.isArray(input) || !input || !input.taskMap ? buildGraph(input) : input;

  if (!graph.valid) {
    const selfLoopError = graph.errors.find((err) => err.includes('cannot depend on itself'));
    return {
      valid: false,
      hasCycle: Boolean(selfLoopError),
      cycle: [],
      executionOrder: [],
      scheduledTasks: [],
      errors: graph.errors,
    };
  }

  const { taskMap, adjList, inDegree } = graph;
  const remainingInDegree = new Map(inDegree);
  const pq = new MinHeap(compareTasks);

  for (const [id, deg] of remainingInDegree.entries()) {
    if (deg === 0) {
      pq.push(taskMap.get(id));
    }
  }

  const scheduledTasks = [];
  const executionOrder = [];

  while (!pq.isEmpty()) {
    const current = pq.pop();
    scheduledTasks.push(current);
    executionOrder.push(current.id);

    const dependents = adjList.get(current.id) || [];
    for (const nextId of dependents) {
      const updatedDegree = remainingInDegree.get(nextId) - 1;
      remainingInDegree.set(nextId, updatedDegree);
      if (updatedDegree === 0) {
        pq.push(taskMap.get(nextId));
      }
    }
  }

  if (executionOrder.length !== taskMap.size) {
    const cycle = findCycle(adjList) || [];
    const cycleMessage =
      cycle.length > 0
        ? `Circular dependency detected: ${cycle.join(' -> ')}.`
        : 'Circular dependency detected.';
    return {
      valid: false,
      hasCycle: true,
      cycle,
      executionOrder: [],
      scheduledTasks: [],
      errors: [cycleMessage],
    };
  }

  return {
    valid: true,
    hasCycle: false,
    cycle: [],
    executionOrder,
    scheduledTasks,
    errors: [],
  };
}

/**
 * Splits Pending tasks into ready (all dependencies Completed) and blocked,
 * ordering ready tasks by priority via Min-Heap.
 *
 * @param {Array<Object>|Object} input - Task array or graph object from buildGraph()
 * @returns {{
 *   valid: boolean,
 *   readyIds: string[],
 *   readyTasks: Object[],
 *   blockedIds: string[],
 *   blockedTasks: Object[],
 *   errors: string[]
 * }}
 */
function getReadyTasks(input) {
  const graph = Array.isArray(input) || !input || !input.taskMap ? buildGraph(input) : input;

  if (!graph.valid) {
    return {
      valid: false,
      readyIds: [],
      readyTasks: [],
      blockedIds: [],
      blockedTasks: [],
      errors: graph.errors,
    };
  }

  const { taskMap, reverseAdjList } = graph;
  const readyHeap = new MinHeap(compareTasks);
  const blockedTasks = [];

  for (const [id, task] of taskMap.entries()) {
    if (task.status !== 'Pending') {
      continue;
    }

    const deps = reverseAdjList.get(id) || [];
    const allCompleted = deps.every((depId) => taskMap.get(depId).status === 'Completed');

    if (allCompleted) {
      readyHeap.push(task);
    } else {
      blockedTasks.push(task);
    }
  }

  const readyTasks = [];
  while (!readyHeap.isEmpty()) {
    readyTasks.push(readyHeap.pop());
  }

  return {
    valid: true,
    readyIds: readyTasks.map((t) => t.id),
    readyTasks,
    blockedIds: blockedTasks.map((t) => t.id),
    blockedTasks,
    errors: [],
  };
}

module.exports = {
  MinHeap,
  compareTasks,
  scheduleByPriority,
  getReadyTasks,
};
