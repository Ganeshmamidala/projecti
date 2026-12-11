const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * Wrapper around fetch that normalizes JSON responses and backend validation errors.
 */
async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errorInfo = payload?.error;
    const detailMsg = Array.isArray(errorInfo?.details)
      ? errorInfo.details.map((d) => d.message).join('; ')
      : '';
    const message = detailMsg
      ? `${errorInfo.message}: ${detailMsg}`
      : errorInfo?.message || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = errorInfo?.details || null;
    throw err;
  }

  return payload?.data;
}

export const api = {
  getHealth: () => apiFetch('/api/health'),
  getMeta: () => apiFetch('/api/meta'),
  getSummary: () => apiFetch('/api/subscriptions/summary'),
  listSubscriptions: (params = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    }
    const qs = query.toString();
    return apiFetch(`/api/subscriptions${qs ? `?${qs}` : ''}`);
  },
  getSubscriptionDetail: (id) => apiFetch(`/api/subscriptions/${id}`),
  createSubscription: (body) =>
    apiFetch('/api/subscriptions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateSubscription: (id, body) =>
    apiFetch(`/api/subscriptions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  updateStatus: (id, status) =>
    apiFetch(`/api/subscriptions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  renewSubscription: (id, note = '') =>
    apiFetch(`/api/subscriptions/${id}/renew`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  deleteSubscription: (id) =>
    apiFetch(`/api/subscriptions/${id}`, {
      method: 'DELETE',
    }),
  updateBudget: (body) =>
    apiFetch('/api/settings/budget', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
};
