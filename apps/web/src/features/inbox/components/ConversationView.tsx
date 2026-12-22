import { ArrowLeft, Check, PanelRight } from 'lucide-react';
import { Link } from 'react-router';
import { ChannelIcon } from '@/components/ChannelIcon';
import { StatusMessage } from '@/components/StatusMessage';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { CHANNELS } from '@/config/channels';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import { ApiError } from '@/lib/api-client';
import { useConversation, useConversationActions } from '../hooks/useConversations';
import { useInboxFilters } from '../hooks/useInboxFilters';
import type { ConversationDetail } from '../types';
import { DetailsPanel } from './DetailsPanel';
import { MessageThread } from './MessageThread';
import { ReplyBox } from './ReplyBox';
import { StatusBadge } from './StatusBadge';

export function ConversationView({ id }: { id: string }) {
  const { data: conversation, error } = useConversation(id);
  const { queryString } = useInboxFilters();

  const isGone = error instanceof ApiError && error.status === 404;
  if (isGone || (error && !conversation)) {
    return (
      <StatusMessage
        title={
          isGone ? 'This enquiry is no longer in your inbox' : "This enquiry couldn't be loaded"
        }
        description={isGone ? 'It may have been sent to another branch.' : error.message}
        action={
          <Button asChild variant="outline">
            <Link to={{ pathname: '/inbox', search: queryString }}>Back to inbox</Link>
          </Button>
        }
      />
    );
  }
  if (!conversation) return <StatusMessage title="Loading enquiry…" />;

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <Header conversation={conversation} queryString={queryString} />
        <MessageThread {...conversation} />
        <ReplyBox conversation={conversation} />
      </div>
      <aside className="hidden w-72 shrink-0 overflow-y-auto border-l xl:block">
        <DetailsPanel conversation={conversation} />
      </aside>
    </div>
  );
}

interface HeaderProps {
  conversation: ConversationDetail;
  queryString: string;
}

function Header({ conversation, queryString }: HeaderProps) {
  const user = useCurrentUser();
  const { resolve } = useConversationActions(conversation.id);
  const { channel, customerName, owner, status, isOverdue } = conversation;
  const canResolve = owner?.id === user.id && status !== 'RESOLVED';

  return (
    <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
      <Button asChild variant="ghost" size="icon" className="-ml-2 lg:hidden">
        <Link to={{ pathname: '/inbox', search: queryString }} aria-label="Back to list">
          <ArrowLeft />
        </Link>
      </Button>
      <ChannelIcon channel={channel} className="size-9 rounded-lg [&_svg]:size-5" />
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-semibold">{customerName}</h1>
        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
          {CHANNELS[channel].label}
          {owner && (
            <>
              , handled by
              <Avatar name={owner.name} src={owner.avatarUrl} className="size-4 text-[7px]" />
              {owner.name}
            </>
          )}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {isOverdue && <Badge variant="destructive">Overdue</Badge>}
        {/* On phones the name needs the room; the list already shows the status. */}
        <span className="max-sm:hidden">
          <StatusBadge {...conversation} />
        </span>
        {canResolve && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => resolve.mutate()}
            disabled={resolve.isPending}
          >
            <Check /> Resolve
          </Button>
        )}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="xl:hidden" aria-label="Details">
              <PanelRight /> <span className="max-sm:hidden">Details</span>
            </Button>
          </SheetTrigger>
          <SheetContent title="Enquiry details">
            <DetailsPanel conversation={conversation} />
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
