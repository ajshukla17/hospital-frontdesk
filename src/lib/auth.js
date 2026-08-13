import { setStoredTokens, clearStoredTokens, getStoredTokens } from './api';

export function getStaffUser() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('km_frontdesk_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getHospitalInfo() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('km_frontdesk_hospital');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStaffSession(accessToken, refreshToken, user, hospital) {
  setStoredTokens(accessToken, refreshToken);
  if (user) localStorage.setItem('km_frontdesk_user', JSON.stringify(user));
  if (hospital) localStorage.setItem('km_frontdesk_hospital', JSON.stringify(hospital));
}

export function clearStaffSession() {
  clearStoredTokens();
  localStorage.removeItem('km_frontdesk_user');
  localStorage.removeItem('km_frontdesk_hospital');
}

export function isAuthenticated() {
  const { accessToken } = getStoredTokens();
  const user = getStaffUser();
  return !!(accessToken && user && user.role === 'front_desk');
}
