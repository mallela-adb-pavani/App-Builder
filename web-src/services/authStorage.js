const TOKEN_KEY = 'catalog_auth_token';
const USER_KEY = 'catalog_auth_user';

export function getAuthToken() {
  return window.localStorage.getItem(TOKEN_KEY) || '';
}

export function setAuthSession(token, user) {
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  }
  if (user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function clearAuthSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export function getStoredUser() {
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}