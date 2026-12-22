import { Prisma } from '@prisma/client';

/** Fields that are safe to return. Never add `hashedPassword` here. */
export const PUBLIC_USER_SELECT = {
  id: true,
  username: true,
  email: true,
  role: true,
  isActive: true,
  isAway: true,
  tenantId: true,
  tenant: { select: { id: true, name: true, slug: true } },
  branchId: true,
  branch: { select: { id: true, name: true } },
  profile: {
    select: {
      firstName: true,
      lastName: true,
      jobTitle: true,
      phone: true,
      avatarUpdatedAt: true,
    },
  },
} satisfies Prisma.UserSelect;

export type CurrentUserData = Prisma.UserGetPayload<{ select: typeof PUBLIC_USER_SELECT }>;

type WithProfile = { username: string; profile: { firstName: string; lastName: string } | null };

export function getFullName({ username, profile }: WithProfile) {
  return profile ? `${profile.firstName} ${profile.lastName}` : username;
}

/** The photo's URL, or null. The version in the URL changes with every new photo. */
export function getAvatarUrl(user: {
  id: string;
  profile: { avatarUpdatedAt: Date | null } | null;
}) {
  const updatedAt = user.profile?.avatarUpdatedAt;
  return updatedAt ? `/api/users/${user.id}/avatar?v=${updatedAt.getTime()}` : null;
}
