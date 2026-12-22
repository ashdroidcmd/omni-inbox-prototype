import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Role, User } from '@/features/auth/types';
import { api } from '@/lib/api-client';

export interface WorkspaceUser extends User {
  isActive: boolean;
  createdAt: string;
}

export interface NewUser {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role: Role;
  branchId?: string;
}

const USERS_KEY = ['users'];

export function useUsers() {
  return useQuery({ queryKey: USERS_KEY, queryFn: () => api.get<WorkspaceUser[]>('/users') });
}

function useRefreshPeople() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: USERS_KEY });
    // The overview's staff table and the inbox's assign list show these people too.
    void queryClient.invalidateQueries({ queryKey: ['overview'] });
    void queryClient.invalidateQueries({ queryKey: ['staff'] });
  };
}

export function useCreateUser() {
  const refresh = useRefreshPeople();
  return useMutation({
    mutationFn: (user: NewUser) => api.post<User>('/users', user),
    onSuccess: (user) => {
      refresh();
      toast.success(`${user.profile?.firstName ?? user.username} can now sign in.`);
    },
  });
}

export function useSetUserActive() {
  const refresh = useRefreshPeople();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch<User>(`/users/${id}/active`, { isActive }),
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });
}
