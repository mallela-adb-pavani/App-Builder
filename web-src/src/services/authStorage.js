const TOKEN_KEY = 'app-builder-auth-token';
const USER_KEY = 'app-builder-auth-user';

function getAuthToken() {
  return window.localStorage.getItem(TOKEN_KEY) || '';
}

function getStoredUser() {
  try {
    const value = window.localStorage.getItem(USER_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    window.localStorage.removeItem(USER_KEY);
    return null;
  }
}

function storeAuthSession(token, user) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user || {}));
}

function clearAuthSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  storeAuthSession
};
