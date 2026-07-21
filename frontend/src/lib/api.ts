// Base URL of the standalone backend (see /backend). Set VITE_API_URL in your
// .env when running locally or in your host's env vars when deployed,
// e.g. VITE_API_URL=https://travel-chacha-api.onrender.com
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export function getToken(): string | null {
  return localStorage.getItem("chacha_token");
}

export function setToken(token: string) {
  localStorage.setItem("chacha_token", token);
}

export function clearToken() {
  localStorage.removeItem("chacha_token");
}

// Drop-in replacement for fetch("/api/...") - prefixes the backend URL and
// attaches the Authorization header automatically when a token is stored.
export function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${API_BASE_URL}${path}`, { ...options, headers });
}
