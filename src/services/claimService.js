import { apiRequest } from './apiClient.js';

export async function fetchMyClaims() {
  const res = await apiRequest('/api/claims', { requireAuth: true });
  return res.claims || [];
}

export async function submitClaimRequest({ item_id, ownership_proof, contact_phone }) {
  const res = await apiRequest('/api/claims', {
    method: 'POST',
    body: { item_id, ownership_proof, contact_phone },
    requireAuth: true,
  });
  return res.claim;
}

export async function withdrawClaimRequest(claimId) {
  await apiRequest(`/api/claims/${claimId}`, { method: 'DELETE', requireAuth: true });
  return true;
}
