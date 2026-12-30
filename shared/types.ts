export type CountdownVisibility = 'personal' | 'shared';

export interface User {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface Countdown {
  id: string;
  ownerId: string;
  ownerName: string;
  visibility: CountdownVisibility;
  title: string;
  startsAt: string;
  targetAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCountdownRequest {
  visibility: CountdownVisibility;
  title: string;
  startsAt: string;
  targetAt: string;
}

export interface ApiError {
  error: string;
}
