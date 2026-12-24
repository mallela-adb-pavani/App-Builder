import actionWebInvoke from '../utils';
import allActions from '../config.json';

function getAuthToken() {
  return window.localStorage.getItem('app-builder-auth-token') || '';
}

async function callAction(actionName, options = {}) {
  const actionUrl = allActions[actionName];
  if (!actionUrl) {
    throw new Error(`Unknown action: ${actionName}`);
  }

  const headers = {};
  if (options.requiresAuth) {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Please log in again.');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  return actionWebInvoke(
    actionUrl,
    headers,
    options.params || {},
    { method: options.method || 'POST' }
  );
}

export { callAction };
