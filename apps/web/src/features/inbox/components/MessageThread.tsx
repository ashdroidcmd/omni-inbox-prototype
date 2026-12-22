import { useEffect, useRef } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { CHANNELS, type Channel } from '@/config/channels';
import { formatDateTime } from '@/lib/format-time';
import { cn } from '@/lib/utils';
import type { Message } from '../types';

interface MessageThreadProps {
  messages: Message[];
  customerName: string;
  channel: Channel;
}

export function MessageThread({ messages, customerName, channel }: MessageThreadProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
      {messages.map((message) => {
        const isReply = message.direction === 'OUTBOUND';
        const name = isReply ? (message.senderName ?? 'Staff') : customerName;
        return (
          <div
            key={message.id}
            data-testid="message"
            className={cn('flex items-end gap-2', isReply && 'flex-row-reverse')}
          >
            <Avatar
              name={name}
              src={isReply ? message.senderAvatarUrl : null}
              className={cn(
                'mb-5 size-7 text-[10px]',
                !isReply && 'bg-secondary text-muted-foreground',
              )}
            />
            <div
              className={cn(
                'flex max-w-[85%] min-w-0 flex-col sm:max-w-[70%]',
                isReply ? 'items-end' : 'items-start',
              )}
            >
              <p
                className={cn(
                  'max-w-full rounded-xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap',
                  isReply ? 'bg-primary text-primary-foreground' : 'bg-secondary',
                )}
              >
                {message.body}
              </p>
              <p className="mt-1 px-1 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/80">{name}</span>
                {isReply && message.senderJobTitle && `, ${message.senderJobTitle}`} via{' '}
                {CHANNELS[channel].label}, {formatDateTime(message.createdAt)}
              </p>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
