const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export function getToken(): string | null {
  return localStorage.getItem('tfg_access_token');
}

export function setSession(token: string, user: unknown): void {
  localStorage.setItem('tfg_access_token', token);
  localStorage.setItem('tfg_user', JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem('tfg_access_token');
  localStorage.removeItem('tfg_user');
}

export function getSavedUser<T>(): T | null {
  const raw = localStorage.getItem('tfg_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const backendMessage =
      data && typeof data === 'object'
        ? Array.isArray(data.message)
          ? data.message.join(', ')
          : data.message
        : null;
    throw new Error(backendMessage || `Error HTTP ${response.status}`);
  }

  return data as T;
}