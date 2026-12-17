const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload;
}

export const api = {
  getHealth: () => requestJson('/health'),
  getSummary: () => requestJson('/releases/summary'),
  getMatrix: () => requestJson('/releases/matrix'),
  listReleases: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return requestJson(`/releases${query ? `?${query}` : ''}`);
  },
  getRelease: (id) => requestJson(`/releases/${id}`),
  createRelease: (data) =>
    requestJson('/releases', { method: 'POST', body: JSON.stringify(data) }),
  promoteRelease: (id, data) =>
    requestJson(`/releases/${id}/promote`, { method: 'POST', body: JSON.stringify(data) }),
  updateRelease: (id, data) =>
    requestJson(`/releases/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteRelease: (id) => requestJson(`/releases/${id}`, { method: 'DELETE' }),
  addChecklistItem: (releaseId, data) =>
    requestJson(`/releases/${releaseId}/checklist`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateChecklistItem: (releaseId, itemId, data) =>
    requestJson(`/releases/${releaseId}/checklist/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteChecklistItem: (releaseId, itemId) =>
    requestJson(`/releases/${releaseId}/checklist/${itemId}`, { method: 'DELETE' }),

  listIncidents: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return requestJson(`/incidents${query ? `?${query}` : ''}`);
  },
  createIncident: (data) =>
    requestJson('/incidents', { method: 'POST', body: JSON.stringify(data) }),
  updateIncident: (id, data) =>
    requestJson(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addIncidentNote: (id, data) =>
    requestJson(`/incidents/${id}/timeline`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteIncident: (id) => requestJson(`/incidents/${id}`, { method: 'DELETE' }),
};
