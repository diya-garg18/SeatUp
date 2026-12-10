// Every call to the server goes through here
export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: JSON.stringify(body) });
  } catch {
    throw new Error('Cannot reach the server. Check your connection');
  }

  const data = await response.json().catch(() => null);

  // the login token ran out: log out and start again
  if (response.status === 401 && token) {
    localStorage.clear();
    window.location.assign('/login');
  }
  if (!response.ok) {
    throw new Error(data?.message ?? 'Cannot reach the server. Please try again');
  }
  return data;
}

export function formatDate(value) {
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}
