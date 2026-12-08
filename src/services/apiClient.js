const TOKEN_KEY = 'campus_session_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

/** Calls the local API server, attaching the session token when there is one. */
export async function apiRequest(path, { method = 'GET', body, file, requireAuth = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  else if (requireAuth) throw new Error('You must be signed in to perform this action.');
  headers['Content-Type'] = file ? file.type : 'application/json';

  let response;
  let json;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: file || (body !== undefined ? JSON.stringify(body) : undefined),
    });
    json = await response.json();
  } catch {
    throw new Error('Cannot reach the local server. Make sure it is running (npm run dev).');
  }

  if (!response.ok) {
    throw new Error(json?.error || `Request failed with status ${response.status}`);
  }
  return json;
}
