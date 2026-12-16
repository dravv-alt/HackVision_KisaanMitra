/**
 * Shared API client helpers for KisanMitra frontend pages.
 */

export const getActiveFarmerId = () => {
  const storedId = localStorage.getItem('kisanmitra_farmer_id');
  if (storedId) return storedId;
  try {
    const onboarding = JSON.parse(localStorage.getItem('kisanmitra_onboarding') || '{}');
    if (onboarding?.farmerId) return onboarding.farmerId;
  } catch {
    // Ignore malformed localStorage state
  }
  return 'F001';
};

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('kisanmitra_auth_token');
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const url = path.startsWith('/api') || path.startsWith('http')
    ? path
    : `/api/v1${path.startsWith('/') ? path : `/${path}`}`;

  return fetch(url, { ...options, headers });
}
