import { apiRequest } from './apiClient.js';
import { validateImageFile } from '../utils/validators.js';

export async function fetchCategories() {
  const res = await apiRequest('/api/categories');
  return res.categories || [];
}

export async function fetchCampusStats() {
  const res = await apiRequest('/api/stats');
  return res.stats;
}

export async function fetchPublicItems({ includeRecovered = true } = {}) {
  const res = await apiRequest(`/api/items?includeRecovered=${includeRecovered ? 'true' : 'false'}`);
  return res.items || [];
}

export async function fetchItemById(id) {
  const res = await apiRequest(`/api/items/${id}`);
  return res.item;
}

export async function fetchUserItems() {
  const res = await apiRequest('/api/my-items', { requireAuth: true });
  return res.items || [];
}

export async function uploadItemImage(file) {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const res = await apiRequest('/api/uploads', { method: 'POST', file, requireAuth: true });
  return res.url;
}

export async function checkDuplicateReports(draft) {
  const res = await apiRequest('/api/items/check-duplicates', { method: 'POST', body: draft });
  return res.matches || [];
}

export function createItemReport(payload) {
  return apiRequest('/api/items', { method: 'POST', body: payload, requireAuth: true });
}

export async function updateItemReport(id, updates) {
  const res = await apiRequest(`/api/items/${id}`, { method: 'PATCH', body: updates, requireAuth: true });
  return res.item;
}

export function deleteItemReport(id) {
  return apiRequest(`/api/items/${id}`, { method: 'DELETE', requireAuth: true });
}

export function flagItemReport(id, flagReason) {
  return apiRequest(`/api/items/${id}`, {
    method: 'PATCH',
    body: { action: 'flag', flag_reason: flagReason },
    requireAuth: true,
  });
}
