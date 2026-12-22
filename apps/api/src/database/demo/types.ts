import { ActivityType, Channel, Role } from '@prisma/client';

export const HOUR = 60;
export const DAY = 24 * HOUR;

/** One fictional business and everything in its workspace. */
export interface DemoTenant {
  id: string;
  name: string;
  slug: string;
  branches: { id: string; name: string }[];
  users: DemoUser[];
  conversations: DemoConversation[];
}

export interface DemoUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  role: Role;
  /** Empty for the owner. */
  branchId: string | null;
  isAway: boolean;
}

export interface DemoMessage {
  minutesAgo: number;
  body: string;
  /** User id of the staff member who replied. Leave out for customer messages. */
  from?: string;
}

export interface DemoActivity {
  minutesAgo: number;
  type: ActivityType;
  userId: string;
  detail?: string;
}

export interface DemoConversation {
  customerName: string;
  customerHandle: string;
  channel: Channel;
  branchId: string | null;
  ownerId?: string;
  resolved?: boolean;
  messages: DemoMessage[];
  activities?: DemoActivity[];
}
