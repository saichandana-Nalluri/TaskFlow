const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001').replace(/\/$/, '');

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

export async function checkHealth() {
  return request('/api/health');
}

export async function fetchExecutionOrder(tasks) {
  return request('/api/schedule/order', {
    method: 'POST',
    body: JSON.stringify({ tasks }),
  });
}

export async function fetchCriticalPath(tasks) {
  return request('/api/schedule/critical-path', {
    method: 'POST',
    body: JSON.stringify({ tasks }),
  });
}

export async function fetchPriorityOrder(tasks) {
  return request('/api/schedule/priority', {
    method: 'POST',
    body: JSON.stringify({ tasks }),
  });
}

export async function fetchDelayImpact(tasks, taskId, delayDays) {
  return request('/api/schedule/delay', {
    method: 'POST',
    body: JSON.stringify({ tasks, taskId, delayDays }),
  });
}

export { API_BASE_URL };
