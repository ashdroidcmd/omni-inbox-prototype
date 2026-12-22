import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getMe, setAway, signIn, signOut } from '../api';
import { getAvatarUrl, type User } from '../types';

const ME_KEY = ['me'];

export function useAccount() {
  const {
    data: user,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: ME_KEY,
    queryFn: getMe,
    // Notices an expired session, or another account signing in from this browser.
    refetchInterval: 30_000,
  });
  return { user: user ?? null, isPending, error, refetch };
}

/** For screens inside the signed-in layout, where a user always exists. */
export function useCurrentUser() {
  const { user } = useAccount();
  if (!user) throw new Error('useCurrentUser must be used inside RequireAuth.');
  return {
    ...user,
    isOwner: user.role.includes('OWNER'),
    fullName: user.profile ? `${user.profile.firstName} ${user.profile.lastName}`.trim() : user.username,
    avatarUrl: getAvatarUrl(user),
  };
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signIn,
    onSuccess: (user) => {
      // Never show one person's data to the next person who signs in.
      queryClient.clear();
      queryClient.setQueryData<User>(ME_KEY, user);
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSuccess: () => queryClient.setQueryData(ME_KEY, null),
    onError: (error) => toast.error(error.message),
  });
}

export function useSetAway() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setAway,
    onSuccess: (user) => {
      queryClient.setQueryData<User>(ME_KEY, user);
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success(
        user.isAway
          ? "You're away. Teammates can now take over your open enquiries."
          : "Welcome back. You're available again.",
      );
    },
    onError: (error) => toast.error(error.message),
  });
}
