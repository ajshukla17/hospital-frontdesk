const rawBase = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'http://localhost:5000';
const cleanBase = rawBase.replace(/\/$/, '');
export const API_BASE = cleanBase.endsWith('/api/v1') ? cleanBase : `${cleanBase}/api/v1`;

export function getStoredTokens() {
  if (typeof window === 'undefined') return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem('km_frontdesk_access_token'),
    refreshToken: localStorage.getItem('km_frontdesk_refresh_token'),
  };
}

export function setStoredTokens(accessToken, refreshToken) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('km_frontdesk_access_token', accessToken);
  localStorage.setItem('km_frontdesk_refresh_token', refreshToken);
}

export function clearStoredTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('km_frontdesk_access_token');
  localStorage.removeItem('km_frontdesk_refresh_token');
}

export async function fetchApi(endpoint, options = {}) {
  const { accessToken } = getStoredTokens();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const res = await fetch(url, { ...options, headers });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      // If unauthorized, could clear token
      if (res.status === 401 && !endpoint.includes('/auth/')) {
        clearStoredTokens();
      }
      return {
        success: false,
        message: json.message || json.error || 'API request failed',
        error: json.message || json.error,
        status: res.status,
      };
    }

    return {
      success: true,
      data: json.data,
      message: json.message,
    };
  } catch (err) {
    return {
      success: false,
      message: err.message || 'Network error connecting to KnockMedic backend',
      error: err.message,
    };
  }
}
