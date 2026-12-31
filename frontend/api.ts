import type {
  Countdown,
  CountdownVisibility,
  CreateCountdownRequest,
  User,
} from '../shared/types.ts';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? `Request failed: ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function fetchCurrentUser(): Promise<User | null> {
  const response = await fetch('/api/me');
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return (await response.json()) as User;
}

export function logout(): Promise<void> {
  return request<void>('/auth/logout', { method: 'POST' });
}

export function fetchCountdowns(
  visibility: CountdownVisibility,
): Promise<Countdown[]> {
  return request<Countdown[]>(`/api/countdowns?visibility=${visibility}`);
}

export function fetchCountdown(id: string): Promise<Countdown> {
  return request<Countdown>(`/api/countdowns/${id}`);
}

export function createCountdown(
  body: CreateCountdownRequest,
): Promise<Countdown> {
  return request<Countdown>('/api/countdowns', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function deleteCountdown(id: string): Promise<void> {
  return request<void>(`/api/countdowns/${id}`, { method: 'DELETE' });
}
