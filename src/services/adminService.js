import { apiRequest } from './apiClient.js';

export function fetchAdminOverview() {
  return apiRequest('/api/admin/overview', { requireAuth: true });
}

export async function updateItemStatusAsAdmin(itemId, payload) {
  const res = await apiRequest(`/api/admin/items/${itemId}`, {
    method: 'PATCH',
    body: payload,
    requireAuth: true,
  });
  return res.item;
}

export function deleteItemAsAdmin(itemId) {
  return apiRequest(`/api/admin/items/${itemId}`, { method: 'DELETE', requireAuth: true });
}

export async function verifyOrRejectClaim(claimId, { decision, reviewer_notes = '' }) {
  const res = await apiRequest(`/api/admin/claims/${claimId}`, {
    method: 'PATCH',
    body: { decision, reviewer_notes },
    requireAuth: true,
  });
  return res.claim;
}

export async function updateUserAsAdmin(payload) {
  const res = await apiRequest('/api/admin/users', {
    method: 'PATCH',
    body: payload,
    requireAuth: true,
  });
  return res.user;
}
