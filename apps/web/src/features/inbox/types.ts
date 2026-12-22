import type { Channel } from '@/config/channels';
import type { Branch } from '@/features/auth/types';
import type { View } from './utils/filters';

export type ConversationStatus = 'NEW' | 'ASSIGNED' | 'WAITING_ON_CUSTOMER' | 'RESOLVED';

export type ActivityType =
  'CLAIMED' | 'TAKEN_OVER' | 'ASSIGNED' | 'MOVED' | 'NOTE' | 'RESOLVED' | 'REOPENED';

type MessageDirection = 'INBOUND' | 'OUTBOUND';

interface ConversationBase {
  id: string;
  customerName: string;
  customerHandle: string;
  channel: Channel;
  status: ConversationStatus;
  /** When the oldest unanswered customer message arrived. */
  waitingSince: string | null;
  lastMessageAt: string;
  createdAt: string;
  /** Null means Unsorted. */
  branch: Branch | null;
  /** The one person handling this enquiry. */
  owner: { id: string; name: string; isAway: boolean; avatarUrl: string | null } | null;
  isOverdue: boolean;
  needsCover: boolean;
}

export interface ConversationSummary extends ConversationBase {
  lastMessage?: { body: string; direction: MessageDirection };
}

export interface Message {
  id: string;
  direction: MessageDirection;
  body: string;
  createdAt: string;
  senderName: string | null;
  senderAvatarUrl: string | null;
  senderJobTitle: string | null;
}

export interface Activity {
  id: string;
  type: ActivityType;
  detail: string | null;
  createdAt: string;
  userName: string | null;
}

export interface ConversationDetail extends ConversationBase {
  messages: Message[];
  activities: Activity[];
}

export interface InboxQuery {
  view: View;
  channel: Channel | null;
  branch: string | null;
  search: string;
}

/** One page of the inbox from the server, with the size of every view. */
export interface InboxPage {
  items: ConversationSummary[];
  /** Where the next page starts, or null on the last page. */
  nextOffset: number | null;
  counts: Record<View, number>;
}
