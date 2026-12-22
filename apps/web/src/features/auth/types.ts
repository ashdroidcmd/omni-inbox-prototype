export type Role = 'STAFF' | 'OWNER';

export interface Branch {
  id: string;
  name: string;
}

/** One business using the app. */
export interface Tenant {
  id: string;
  name: string;
  /** What staff type as their workspace to sign in. */
  slug: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: Role[];
  isAway: boolean;
  tenant: Tenant;
  branch: Branch | null;
  profile: Profile | null;
}

export interface Profile {
  firstName: string;
  lastName: string;
  jobTitle: string | null;
  phone: string | null;
  /** When the photo last changed. Null means no photo. */
  avatarUpdatedAt: string | null;
}

/** The photo's URL. The version changes with every new photo, so caches never go stale. */
export function getAvatarUrl({ id, profile }: Pick<User, 'id' | 'profile'>) {
  const updatedAt = profile?.avatarUpdatedAt;
  return updatedAt ? `/api/users/${id}/avatar?v=${new Date(updatedAt).getTime()}` : null;
}

export interface Credentials {
  workspace: string;
  username: string;
  password: string;
}
