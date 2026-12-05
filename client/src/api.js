// One helper for every call to the backend.
// Usage:
//   const expenses = await api('/api/expenses');
//   await api('/api/expenses', { method: 'POST', body: { description, amount } });

export function getToken() {
  return localStorage.getItem('token');
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

// Money is stored in cents: formatMoney(9000) -> "$90.00"
export function formatMoney(cents) {
  return `$${(Math.abs(cents) / 100).toFixed(2)}`;
}