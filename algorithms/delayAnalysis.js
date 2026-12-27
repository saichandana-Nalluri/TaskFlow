/**
 * Delay Analysis & Due-Date Risk Checker for TaskFlow (RescueFlow)
 *
 * Uses calculateCriticalPath() to:
 *   - Simulate delaying a specific task by N days and compute exact impact on
 *     downstream tasks, slack absorption, critical path changes, and total project duration.
 *   - Compare planned finish dates against task dueDate fields to flag schedule risks.
 */

const { buildGraph } = require('./graphBuilder');
const { calculateCriticalPath } = require('./criticalPath');

const EPSILON = 1e-9;

function roundFloat(val) {
  return Math.abs(val) < EPSILON ? 0 : Math.round(val * 1e6) / 1e6;
}

function parseUtcDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return null;
  }
  const time = Date.parse(dateStr);
  if (Number.isNaN(time)) {
    return null;
  }
  const d = new Date(time);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Simulates delaying one task by `delayDays` and reports full schedule impact.
 * Does not mutate the input tasks array.
 *
 * @param {Array<Object>} tasks
 * @param {string} taskId
 * @param {number} delayDays - Non-negative number of days the task is delayed
 * @param {{ projectStartDate?: string }} [options]
 * @returns {{
 *   valid: boolean,
 *   hasCycle: boolean,
 *   cycle: string[],
 *   delayedTaskId: string,
 *   delayDays: number,
 *   originalSlack: number,
 *   absorbableBySlack: boolean,
 *   exceedsSlack: boolean,
 *   originalProjectDuration: number,
 *   newProjectDuration: number,
 *   projectDelayDays: number,
 *   originalCriticalPath: string[],
 *   newCriticalPath: string[],
 *   criticalPathChanged: boolean,
 *   affectedTasks: Object[],
 *   errors: string[]
 * }}
 */
function analyzeDelay(tasks, taskId, delayDays, options = {}) {
  const emptyError = (errors, hasCycle = false, cycle = []) => ({
    valid: false,
    hasCycle,
    cycle,
    delayedTaskId: taskId,
    delayDays,
    originalSlack: 0,
    absorbableBySlack: false,
    exceedsSlack: false,
    originalProjectDuration: 0,
    newProjectDuration: 0,
    projectDelayDays: 0,
    originalCriticalPath: [],
    newCriticalPath: [],
    criticalPathChanged: false,
    affectedTasks: [],
    errors,
  });

  if (typeof taskId !== 'string' || !taskId.trim()) {
    return emptyError(['taskId must be a non-empty string.']);
  }

  if (typeof delayDays !== 'number' || !Number.isFinite(delayDays) || delayDays < 0) {
    return emptyError(['delayDays must be a valid non-negative number.']);
  }

  const normalizedId = taskId.trim();
  const baseGraph = buildGraph(tasks);
  if (!baseGraph.valid) {
    return emptyError(baseGraph.errors);
  }

  if (!baseGraph.taskMap.has(normalizedId)) {
    return emptyError([`Task "${normalizedId}" was not found.`]);
  }

  const baseline = calculateCriticalPath(baseGraph, options);
  if (!baseline.valid) {
    return emptyError(baseline.errors, baseline.hasCycle, baseline.cycle);
  }

  const updatedTasks = tasks.map((task) => {
    const id = typeof task.id === 'string' ? task.id.trim() : '';
    if (id === normalizedId) {
      return { ...task, duration: task.duration + delayDays };
    }
    return { ...task };
  });

  const updated = calculateCriticalPath(updatedTasks, options);
  if (!updated.valid) {
    return emptyError(updated.errors, updated.hasCycle, updated.cycle);
  }

  const originalSlack = baseline.schedule[normalizedId].slack;
  const projectDelayDays = roundFloat(updated.projectDuration - baseline.projectDuration);
  const affectedTasks = [];

  for (const oldEntry of baseline.orderedSchedule) {
    const newEntry = updated.schedule[oldEntry.id];
    const finishShift = roundFloat(newEntry.earliestFinish - oldEntry.earliestFinish);
    const startShift = roundFloat(newEntry.earliestStart - oldEntry.earliestStart);

    if (Math.abs(finishShift) >= EPSILON || Math.abs(startShift) >= EPSILON) {
      const impact = {
        id: oldEntry.id,
        taskName: oldEntry.taskName,
        isDelayedTask: oldEntry.id === normalizedId,
        oldEarliestStart: oldEntry.earliestStart,
        newEarliestStart: newEntry.earliestStart,
        oldEarliestFinish: oldEntry.earliestFinish,
        newEarliestFinish: newEntry.earliestFinish,
        startShiftDays: startShift,
        finishShiftDays: finishShift,
        oldSlack: oldEntry.slack,
        newSlack: newEntry.slack,
        wasCritical: oldEntry.isCritical,
        isCritical: newEntry.isCritical,
        becameCritical: !oldEntry.isCritical && newEntry.isCritical,
      };

      if (newEntry.plannedEndDate) {
        impact.oldPlannedEndDate = oldEntry.plannedEndDate;
        impact.newPlannedEndDate = newEntry.plannedEndDate;
      }

      affectedTasks.push(impact);
    }
  }

  const criticalPathChanged =
    baseline.criticalPath.length !== updated.criticalPath.length ||
    baseline.criticalPath.some((id, idx) => id !== updated.criticalPath[idx]);

  return {
    valid: true,
    hasCycle: false,
    cycle: [],
    delayedTaskId: normalizedId,
    delayDays,
    originalSlack,
    absorbableBySlack: delayDays <= originalSlack + EPSILON,
    exceedsSlack: delayDays > originalSlack + EPSILON,
    originalProjectDuration: baseline.projectDuration,
    newProjectDuration: updated.projectDuration,
    projectDelayDays,
    originalCriticalPath: baseline.criticalPath,
    newCriticalPath: updated.criticalPath,
    criticalPathChanged,
    affectedTasks,
    errors: [],
  };
}

/**
 * Compares each task's projected finish date against its dueDate.
 * If options.projectStartDate is omitted, uses the earliest valid task startDate.
 *
 * @param {Array<Object>} tasks
 * @param {{ projectStartDate?: string }} [options]
 * @returns {{
 *   valid: boolean,
 *   hasCycle: boolean,
 *   cycle: string[],
 *   projectStartDate: string|null,
 *   atRiskTasks: Object[],
 *   onTrackTasks: Object[],
 *   errors: string[]
 * }}
 */
function checkDueDateRisks(tasks, options = {}) {
  let effectiveStartDate = options.projectStartDate || null;

  if (!effectiveStartDate && Array.isArray(tasks)) {
    let minTime = Infinity;
    let minDateStr = null;
    for (const task of tasks) {
      const time = parseUtcDate(task && task.startDate);
      if (time !== null && time < minTime) {
        minTime = time;
        minDateStr = new Date(time).toISOString().slice(0, 10);
      }
    }
    effectiveStartDate = minDateStr;
  }

  const cpm = calculateCriticalPath(
    tasks,
    effectiveStartDate ? { projectStartDate: effectiveStartDate } : {}
  );

  if (!cpm.valid) {
    return {
      valid: false,
      hasCycle: cpm.hasCycle,
      cycle: cpm.cycle,
      projectStartDate: effectiveStartDate,
      atRiskTasks: [],
      onTrackTasks: [],
      errors: cpm.errors,
    };
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const atRiskTasks = [];
  const onTrackTasks = [];

  for (const entry of cpm.orderedSchedule) {
    const rawTask = tasks.find((t) => t && typeof t.id === 'string' && t.id.trim() === entry.id);
    const dueMs = parseUtcDate(rawTask && rawTask.dueDate);
    const plannedEndMs = parseUtcDate(entry.plannedEndDate);

    if (dueMs === null || plannedEndMs === null) {
      continue;
    }

    const daysLate = roundFloat((plannedEndMs - dueMs) / msPerDay);
    const summary = {
      id: entry.id,
      taskName: entry.taskName,
      status: entry.status,
      plannedEndDate: entry.plannedEndDate,
      dueDate: new Date(dueMs).toISOString().slice(0, 10),
      daysLate: daysLate > 0 ? daysLate : 0,
      isCritical: entry.isCritical,
      slack: entry.slack,
    };

    if (daysLate > EPSILON) {
      atRiskTasks.push(summary);
    } else {
      onTrackTasks.push(summary);
    }
  }

  return {
    valid: true,
    hasCycle: false,
    cycle: [],
    projectStartDate: effectiveStartDate,
    atRiskTasks,
    onTrackTasks,
    errors: [],
  };
}

module.exports = {
  analyzeDelay,
  checkDueDateRisks,
};
