const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api').replace(/\/+$/, '');
const API_BASE_URL = RAW_BASE.endsWith('/api') ? RAW_BASE : `${RAW_BASE}/api`;

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = { valid: false, errors: [`Unexpected response (${response.status}) from backend.`] };
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}

// Health & Scheduling endpoints (INTEGRATION.md)
export async function checkHealth() {
  return request('/health');
}

// Live SQLite task endpoints
export async function fetchTasks() {
  return request('/tasks');
}

export async function createTask(task) {
  return request('/tasks', {
    method: 'POST',
    body: JSON.stringify(task),
  });
}

export async function updateTask(id, task) {
  return request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(task),
  });
}

export async function deleteTask(id) {
  return request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}


export async function fetchExecutionOrder(tasks) {
  return request('/schedule/order', {
    method: 'POST',
    body: JSON.stringify({ tasks }),
  });
}

export async function fetchCriticalPath(tasks) {
  return request('/schedule/critical-path', {
    method: 'POST',
    body: JSON.stringify({ tasks }),
  });
}

export async function fetchPriorityOrder(tasks) {
  return request('/schedule/priority', {
    method: 'POST',
    body: JSON.stringify({ tasks }),
  });
}

export async function fetchDelayImpact(tasks, taskId, delayDays) {
  return request('/schedule/delay', {
    method: 'POST',
    body: JSON.stringify({ tasks, taskId, delayDays }),
  });
}

// Live SQLite resource endpoints (from backend commit 134944d)
export async function fetchResources() {
  return request('/resources');
}

export async function fetchResourceSummary() {
  return request('/resources/summary');
}

export async function createResource(resource) {
  return request('/resources', {
    method: 'POST',
    body: JSON.stringify(resource),
  });
}

export async function updateResource(id, resource) {
  return request(`/resources/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(resource),
  });
}

export async function deleteResource(id) {
  return request(`/resources/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchTaskResources(taskId) {
  return request(`/task-resources/${encodeURIComponent(taskId)}`);
}

export async function assignTaskResource(taskId, resourceId, requiredQuantity) {
  return request('/task-resources', {
    method: 'POST',
    body: JSON.stringify({ taskId, resourceId, requiredQuantity }),
  });
}

export async function removeTaskResource(taskId, resourceId) {
  return request(
    `/task-resources/${encodeURIComponent(taskId)}/${encodeURIComponent(resourceId)}`,
    { method: 'DELETE' }
  );
}

export async function fetchResourceReadiness(taskId) {
  return request(`/resource-readiness/${encodeURIComponent(taskId)}`);
}

export { API_BASE_URL };
