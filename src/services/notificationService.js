import { apiRequest } from './apiClient.js';

export async function fetchNotifications() {
  const res = await apiRequest('/api/notifications', { requireAuth: true });
  return res.notifications || [];
}

export function markNotificationRead(id) {
  return apiRequest('/api/notifications', { method: 'PATCH', body: { id }, requireAuth: true });
}

export function markAllNotificationsRead() {
  return apiRequest('/api/notifications', { method: 'PATCH', body: { markAll: true }, requireAuth: true });
}
