import { api, ApiError } from '@/lib/api-client';
import type { Credentials, User } from './types';

export const signIn = (credentials: Credentials) => api.post<User>('/auth/sign-in', credentials);

export const signOut = () => api.post<void>('/auth/sign-out');

export const setAway = (isAway: boolean) => api.patch<User>('/users/me/away', { isAway });

/** Returns null when nobody is signed in. */
export async function getMe(): Promise<User | null> {
  try {
    return await api.get<User>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
