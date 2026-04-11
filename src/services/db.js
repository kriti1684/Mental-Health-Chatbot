import { getToken } from './auth';

const BACKEND_URL = 'http://localhost:5000';

// Generate a unique session ID once per browser session
export function getSessionId() {
  let id = sessionStorage.getItem('chatSessionId');
  if (!id) {
    id = `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem('chatSessionId', id);
  }
  return id;
}

// Forcibly set an existing session ID (used when loading a past chat)
export function setSessionId(id) {
  sessionStorage.setItem('chatSessionId', id);
}

// Call this after every bot reply to save the full conversation
export async function saveConversation(messages) {
  try {
    await fetch(`${BACKEND_URL}/api/conversation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({
        sessionId: getSessionId(),
        messages   // your full messages array from React state
      })
    });
  } catch (error) {
    console.error("Failed to save conversation to backend:", error);
  }
}

// Fetch all conversation histories
export async function getAllConversations() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/conversations`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    if (!res.ok) throw new Error('Network response was not ok');
    return await res.json();
  } catch (error) {
    console.error("Failed to fetch conversations from backend:", error);
    return [];
  }
}
