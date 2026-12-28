/**
 * Graph Builder & Input Validator for TaskFlow (RescueFlow)
 *
 * Converts a list of task objects into a validated directed graph
 * (adjacency list, reverse adjacency list, in-degree map, and edge list)
 * used by cycle detection, topological sort, priority scheduling,
 * critical path analysis, and delay analysis.
 *
 * Edge direction: dependency -> dependent task (u -> v means u must finish before v starts).
 */

const PRIORITY_MAP = {
  1: 1,
  2: 2,
  3: 3,
  high: 1,
  medium: 2,
  low: 3,
};

const VALID_STATUSES = {
  pending: 'Pending',
  'in progress': 'In Progress',
  completed: 'Completed',
};

/**
 * Normalizes priority into a numeric value (1 = High, 2 = Medium, 3 = Low).
 * Accepts 1/2/3 or "High"/"Medium"/"Low" (case-insensitive).
 * Defaults to 2 (Medium) if omitted.
 *
 * @param {number|string|undefined|null} priority
 * @returns {number|null} 1, 2, 3, or null if invalid
 */
function normalizePriority(priority) {
  if (priority === undefined || priority === null || priority === '') {
    return 2;
  }

  if (typeof priority === 'number' && PRIORITY_MAP[priority] !== undefined) {
    return PRIORITY_MAP[priority];
  }

  if (typeof priority === 'string') {
    const key = priority.trim().toLowerCase();
    if (PRIORITY_MAP[key] !== undefined) {
      return PRIORITY_MAP[key];
    }
  }

  return null;
}

/**
 * Normalizes task status into "Pending", "In Progress", or "Completed".
 * Defaults to "Pending" if omitted.
 *
 * @param {string|undefined|null} status
 * @returns {string|null} Normalized status or null if invalid
 */
function normalizeStatus(status) {
  if (status === undefined || status === null || status === '') {
    return 'Pending';
  }

  if (typeof status !== 'string') {
    return null;
  }

  return VALID_STATUSES[status.trim().toLowerCase()] || null;
}

/**
 * Validates tasks and builds the directed dependency graph.
 *
 * @param {Array<Object>} tasks
 * @returns {{
 *   valid: boolean,
 *   errors: string[],
 *   taskMap: Map<string, Object>,
 *   adjList: Map<string, string[]>,
 *   reverseAdjList: Map<string, string[]>,
 *   inDegree: Map<string, number>,
 *   edges: Array<{ from: string, to: string }>
 * }}
 */
function buildGraph(tasks) {
  const errors = [];
  const taskMap = new Map();
  const adjList = new Map();
  const reverseAdjList = new Map();
  const inDegree = new Map();
  const edges = [];

  if (!Array.isArray(tasks)) {
    return {
      valid: false,
      errors: ['Input must be an array of task objects.'],
      taskMap,
      adjList,
      reverseAdjList,
      inDegree,
      edges,
    };
  }

  // Pass 1: Validate individual task fields and populate taskMap
  for (let i = 0; i < tasks.length; i += 1) {
    const raw = tasks[i];

    if (!raw || typeof raw !== 'object') {
      errors.push(`Task at index ${i} must be an object.`);
      continue;
    }

    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id) {
      errors.push(`Task at index ${i} is missing a valid non-empty string "id".`);
      continue;
    }

    if (taskMap.has(id)) {
      errors.push(`Duplicate task ID detected: "${id}".`);
      continue;
    }

    if (typeof raw.duration !== 'number' || !Number.isFinite(raw.duration) || raw.duration < 0) {
      errors.push(`Task "${id}" must have a valid non-negative numeric "duration".`);
      continue;
    }

    const priority = normalizePriority(raw.priority);
    if (priority === null) {
      errors.push(
        `Task "${id}" has invalid priority "${raw.priority}". Expected 1/2/3 or "High"/"Medium"/"Low".`
      );
      continue;
    }

    const status = normalizeStatus(raw.status);
    if (status === null) {
      errors.push(
        `Task "${id}" has invalid status "${raw.status}". Expected "Pending", "In Progress", or "Completed".`
      );
      continue;
    }

    let rawDeps = [];
    if (raw.dependencies !== undefined && raw.dependencies !== null) {
      if (!Array.isArray(raw.dependencies)) {
        errors.push(`Task "${id}" field "dependencies" must be an array of task IDs.`);
        continue;
      }
      rawDeps = raw.dependencies;
    }

    // Deduplicate dependencies so in-degree is never double-counted
    const uniqueDeps = [];
    const seenDeps = new Set();
    let hasInvalidDepEntry = false;

    for (const dep of rawDeps) {
      if (typeof dep !== 'string' || !dep.trim()) {
        errors.push(`Task "${id}" contains an invalid dependency entry.`);
        hasInvalidDepEntry = true;
        break;
      }
      const depId = dep.trim();
      if (!seenDeps.has(depId)) {
        seenDeps.add(depId);
        uniqueDeps.push(depId);
      }
    }

    if (hasInvalidDepEntry) {
      continue;
    }

    const normalizedTask = {
      ...raw,
      id,
      taskName: typeof raw.taskName === 'string' ? raw.taskName.trim() : id,
      description: typeof raw.description === 'string' ? raw.description : '',
      duration: raw.duration,
      priority,
      status,
      dependencies: uniqueDeps,
    };

    taskMap.set(id, normalizedTask);
    adjList.set(id, []);
    reverseAdjList.set(id, []);
    inDegree.set(id, 0);
  }

  // Pass 2: Validate dependency references and build graph edges
  for (const [id, task] of taskMap.entries()) {
    for (const depId of task.dependencies) {
      if (depId === id) {
        errors.push(`Task "${id}" cannot depend on itself.`);
        continue;
      }

      if (!taskMap.has(depId)) {
        errors.push(`Task "${id}" depends on missing task ID "${depId}".`);
        continue;
      }

      adjList.get(depId).push(id);
      reverseAdjList.get(id).push(depId);
      inDegree.set(id, inDegree.get(id) + 1);
      edges.push({ from: depId, to: id });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    taskMap,
    adjList,
    reverseAdjList,
    inDegree,
    edges,
  };
}

module.exports = {
  buildGraph,
  normalizePriority,
  normalizeStatus,
};
