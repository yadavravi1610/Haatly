// The token that our backend gives after signing in. It is kept in the browser, so a reload
// or another tab stays signed in.
const KEY = 'haatly-token';
const listeners = new Set();

export const getToken = () => localStorage.getItem(KEY);
export const saveToken = (token) => localStorage.setItem(KEY, token);
export const clearToken = () => localStorage.removeItem(KEY);

// The backend no longer accepts this token. A newer one, from another tab, is left alone.
export const endSession = (token) => {
  if (getToken() !== token) return;
  clearToken();
  listeners.forEach((listener) => listener());
};

export const onSessionEnd = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// Calls the listener when another tab signs in or out
export const onOtherTab = (listener) => {
  const handle = ({ key, newValue }) => { if (key === KEY) listener(newValue); };
  window.addEventListener('storage', handle);
  return () => window.removeEventListener('storage', handle);
};
