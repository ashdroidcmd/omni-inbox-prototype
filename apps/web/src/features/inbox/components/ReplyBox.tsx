import { Hand, Lock, Send, UserRoundCheck } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CHANNELS } from '@/config/channels';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import { useConversationActions } from '../hooks/useConversations';
import type { ConversationDetail } from '../types';

/** Shows the reply form to the owner, and tells everyone else why they can't reply. */
export function ReplyBox({ conversation }: { conversation: ConversationDetail }) {
  const user = useCurrentUser();
  const { claim, takeOver } = useConversationActions(conversation.id);
  const { owner } = conversation;

  if (owner?.id === user.id) return <ReplyForm conversation={conversation} />;

  if (user.isOwner) {
    return (
      <Notice icon={<Lock />}>
        {owner ? `${owner.name} is handling this.` : 'Nobody is handling this yet.'} You can assign
        it from the details panel.
      </Notice>
    );
  }

  if (!owner) {
    return (
      <Notice
        icon={<Hand />}
        action={
          <Button onClick={() => claim.mutate()} disabled={claim.isPending}>
            Claim enquiry
          </Button>
        }
      >
        Nobody is handling this yet. Claim it to reply.
      </Notice>
    );
  }

  if (conversation.needsCover) {
    return (
      <Notice
        icon={<UserRoundCheck />}
        action={
          <Button onClick={() => takeOver.mutate()} disabled={takeOver.isPending}>
            Take over
          </Button>
        }
      >
        {owner.name} is away. Read the history and notes, then take over to reply.
      </Notice>
    );
  }

  return <Notice icon={<Lock />}>{owner.name} is handling this. Only they can reply.</Notice>;
}

function ReplyForm({ conversation }: { conversation: ConversationDetail }) {
  const { reply } = useConversationActions(conversation.id);
  const [body, setBody] = useState('');
  const canSend = body.trim() !== '' && !reply.isPending;

  function send(event: FormEvent | KeyboardEvent) {
    event.preventDefault();
    // The draft is kept if sending fails.
    if (canSend) reply.mutate(body, { onSuccess: () => setBody('') });
  }

  return (
    <form onSubmit={send} className="border-t p-3">
      <Textarea
        aria-label={`Reply to ${conversation.customerName}`}
        placeholder={`Reply to ${conversation.customerName} on ${CHANNELS[conversation.channel].label}`}
        maxLength={2000}
        value={body}
        onChange={({ target }) => setBody(target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) send(event);
        }}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {conversation.status === 'RESOLVED'
            ? 'Replying reopens this enquiry.'
            : 'Ctrl+Enter to send'}
        </p>
        <Button type="submit" disabled={!canSend}>
          <Send /> Send reply
        </Button>
      </div>
    </form>
  );
}

interface NoticeProps {
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

function Notice({ icon, action, children }: NoticeProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t bg-muted p-4 text-sm">
      <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
      <p className="min-w-40 flex-1">{children}</p>
      {action}
    </div>
  );
}
