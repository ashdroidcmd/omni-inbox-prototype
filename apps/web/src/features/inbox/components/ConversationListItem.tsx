import { Clock } from 'lucide-react';
import { Link } from 'react-router';
import { ChannelIcon } from '@/components/ChannelIcon';
import { CHANNELS } from '@/config/channels';
import { formatElapsed } from '@/lib/format-time';
import { cn } from '@/lib/utils';
import type { ConversationSummary } from '../types';
import { StatusBadge } from './StatusBadge';

interface ConversationListItemProps {
  conversation: ConversationSummary;
  isSelected: boolean;
  queryString: string;
}

export function ConversationListItem({
  conversation,
  isSelected,
  queryString,
}: ConversationListItemProps) {
  const { id, customerName, channel, branch, owner, lastMessage, waitingSince } = conversation;

  return (
    <Link
      to={{ pathname: `/inbox/${id}`, search: queryString }}
      aria-current={isSelected || undefined}
      className={cn(
        'flex gap-3 border-b px-4 py-3 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset',
        isSelected && 'bg-accent hover:bg-accent',
      )}
    >
      <ChannelIcon channel={channel} className="mt-0.5 size-8 rounded-lg [&_svg]:size-4" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-sm font-medium">{customerName}</p>
          {waitingSince ? (
            <span
              className={cn(
                'flex shrink-0 items-center gap-1 text-xs',
                conversation.isOverdue ? 'font-medium text-destructive' : 'text-muted-foreground',
              )}
            >
              <Clock className="size-3" /> Waiting {formatElapsed(waitingSince)}
            </span>
          ) : (
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatElapsed(conversation.lastMessageAt)}
            </span>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {CHANNELS[channel].label}, {branch?.name ?? 'Unsorted'}
        </p>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          {lastMessage?.direction === 'OUTBOUND' && 'Reply: '}
          {lastMessage?.body}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <StatusBadge {...conversation} />
          {owner && <span className="truncate text-xs text-muted-foreground">{owner.name}</span>}
        </div>
      </div>
    </Link>
  );
}
