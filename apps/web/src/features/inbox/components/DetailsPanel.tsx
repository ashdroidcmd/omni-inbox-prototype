import { useState, type FormEvent, type ReactNode } from 'react';
import { ChannelIcon } from '@/components/ChannelIcon';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CHANNELS } from '@/config/channels';
import { useCurrentUser } from '@/features/auth/hooks/useAccount';
import { useBranches, useConversationActions, useStaff } from '../hooks/useConversations';
import type { ConversationDetail } from '../types';
import { ActivityList } from './ActivityList';

export function DetailsPanel({ conversation }: { conversation: ConversationDetail }) {
  const { isOwner } = useCurrentUser();
  const { channel, customerHandle, branch, owner, status, activities } = conversation;

  return (
    <div className="divide-y">
      <Section title="Customer">
        <p className="flex items-center gap-2 text-sm">
          <ChannelIcon channel={channel} /> {CHANNELS[channel].label}
        </p>
        <p className="mt-1.5 text-sm break-words text-muted-foreground">{customerHandle}</p>
      </Section>

      <Section title="Handled by">
        <p className="text-sm">
          {owner ? owner.name : 'Nobody yet'}
          {owner?.isAway && <span className="text-warning"> (away)</span>}
        </p>
        {isOwner && status !== 'RESOLVED' && <AssignSelect conversation={conversation} />}
      </Section>

      <Section title="Branch">
        <p className="text-sm">{branch?.name ?? 'Unsorted'}</p>
        {!owner && <MoveSelect conversation={conversation} />}
      </Section>

      <Section title="Internal notes and activity">
        <NoteForm conversationId={conversation.id} />
        <ActivityList activities={activities} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="p-4">
      <h3 className="mb-2 text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function AssignSelect({ conversation }: { conversation: ConversationDetail }) {
  const { data: staff = [] } = useStaff(true);
  const { assign } = useConversationActions(conversation.id);

  return (
    <Select value="" onValueChange={(userId) => assign.mutate(userId)} disabled={assign.isPending}>
      <SelectTrigger aria-label="Assign to" className="mt-2">
        <SelectValue placeholder={conversation.owner ? 'Reassign to…' : 'Assign to…'} />
      </SelectTrigger>
      <SelectContent>
        {staff
          .filter(({ id }) => id !== conversation.owner?.id)
          .map(({ id, profile, username, branch, isAway }) => (
            <SelectItem key={id} value={id} disabled={isAway}>
              {profile ? `${profile.firstName} ${profile.lastName}` : username}, {branch?.name}
              {isAway && ' (away)'}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}

function MoveSelect({ conversation }: { conversation: ConversationDetail }) {
  const { data: branches = [] } = useBranches();
  const { move } = useConversationActions(conversation.id);

  return (
    <Select value="" onValueChange={(branchId) => move.mutate(branchId)} disabled={move.isPending}>
      <SelectTrigger aria-label="Send to branch" className="mt-2">
        <SelectValue placeholder="Send to branch…" />
      </SelectTrigger>
      <SelectContent>
        {branches
          .filter(({ id }) => id !== conversation.branch?.id)
          .map(({ id, name }) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}

function NoteForm({ conversationId }: { conversationId: string }) {
  const { addNote } = useConversationActions(conversationId);
  const [body, setBody] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    addNote.mutate(body, { onSuccess: () => setBody('') });
  }

  return (
    <form onSubmit={handleSubmit} className="mb-5 space-y-2">
      <Textarea
        aria-label="Internal note"
        placeholder="Add a note for your team. Customers never see it."
        maxLength={2000}
        value={body}
        onChange={({ target }) => setBody(target.value)}
      />
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={!body.trim() || addNote.isPending}
      >
        Add note
      </Button>
    </form>
  );
}
