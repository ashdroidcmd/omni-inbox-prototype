import type { Channel } from '@/config/channels';
import type { ConversationSummary } from '../types';

export type View = 'open' | 'mine' | 'unclaimed' | 'overdue' | 'cover' | 'resolved';

/** The value used for conversations that have no branch. */
export const UNSORTED = 'unsorted';

export const VIEWS: Record<View, { label: string; empty: string }> = {
  open: { label: 'All open', empty: 'No open enquiries.' },
  mine: { label: 'Mine', empty: "You aren't handling any enquiries. Claim one to start." },
  unclaimed: { label: 'Unclaimed', empty: 'Every enquiry has someone on it.' },
  overdue: { label: 'Overdue', empty: 'Nobody has waited more than an hour.' },
  cover: { label: 'Needs cover', empty: 'Nothing is waiting on someone who is away.' },
  resolved: { label: 'Resolved', empty: 'No resolved enquiries yet.' },
};

export function isInView(conversation: ConversationSummary, view: View, userId: string) {
  if (view === 'resolved') return conversation.status === 'RESOLVED';
  if (conversation.status === 'RESOLVED') return false;

  switch (view) {
    case 'open':
      return true;
    case 'mine':
      return conversation.owner?.id === userId;
    case 'unclaimed':
      return !conversation.owner;
    case 'overdue':
      return conversation.isOverdue;
    case 'cover':
      return conversation.needsCover;
  }
}

export interface Filters {
  channel: Channel | null;
  branch: string | null;
  search: string;
}

export function matchesFilters(conversation: ConversationSummary, filters: Filters) {
  const { channel, branch, search } = filters;
  if (channel && conversation.channel !== channel) return false;
  if (branch && (conversation.branch?.id ?? UNSORTED) !== branch) return false;

  const text = `${conversation.customerName} ${conversation.customerHandle} ${conversation.lastMessage?.body ?? ''}`;
  return text.toLowerCase().includes(search.trim().toLowerCase());
}
