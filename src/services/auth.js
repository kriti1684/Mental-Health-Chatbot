const BACKEND_URL = 'http://localhost:5000';

export function getToken() {
  return localStorage.getItem('emotichat_token');
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('emotichat_token', token);
  } else {
    localStorage.removeItem('emotichat_token');
  }
}

export function getUser() {
  const user = localStorage.getItem('emotichat_user');
  return user ? JSON.parse(user) : null;
}

export function setUser(user) {
  if (user) {
    localStorage.setItem('emotichat_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('emotichat_user');
  }
}

export function logout() {
  setToken(null);
  setUser(null);
  sessionStorage.removeItem('chatSessionId');
}

export async function login(username, password) {
  const res = await fetch(`${BACKEND_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  
  setToken(data.token);
  setUser(data.user);
  return data;
}

export async function register(username, password) {
  const res = await fetch(`${BACKEND_URL}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  
  setToken(data.token);
  setUser(data.user);
  return data;
}
