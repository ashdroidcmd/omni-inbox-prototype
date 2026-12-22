import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { User } from '@/features/auth/types';
import { api } from '@/lib/api-client';

export interface ProfileInput {
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  phone: string;
}

/** Saves the new account, and refreshes the screens that show names and photos. */
function useSaveMe<Input>(mutationFn: (input: Input) => Promise<User>, message: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      queryClient.setQueryData<User>(['me'], user);
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['overview'] });
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(message);
    },
    onError: (error) => toast.error(error.message),
  });
}

export const useUpdateProfile = () =>
  useSaveMe((input: ProfileInput) => api.patch<User>('/users/me/profile', input), 'Profile saved.');

export const useSetAvatar = () =>
  useSaveMe((image: string) => api.put<User>('/users/me/avatar', { image }), 'Photo updated.');

export const useRemoveAvatar = () =>
  useSaveMe(() => api.delete<User>('/users/me/avatar'), 'Photo removed.');

const AVATAR_SIZE = 256;

/** Crops the photo to a centred square and shrinks it, so uploads stay small. */
export async function resizeToAvatar(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose a photo under 10 MB.');

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That image couldn't be read. Try a JPEG or PNG.");
  });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  canvas
    .getContext('2d')!
    .drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_SIZE,
      AVATAR_SIZE,
    );
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
