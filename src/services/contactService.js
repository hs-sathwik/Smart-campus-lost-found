import { apiRequest } from './apiClient.js';

export function submitContactMessage(payload) {
  return apiRequest('/api/contact', { method: 'POST', body: payload });
}
