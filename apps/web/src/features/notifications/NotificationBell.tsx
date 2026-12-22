import { Bell, Hand, MessageSquare, UserRoundCheck } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { formatElapsed } from '@/lib/format-time';
import { cn } from '@/lib/utils';
import { useNotifications, type AppNotification } from './NotificationsProvider';

const ICONS: Record<AppNotification['kind'], typeof Bell> = {
  NEW_MESSAGE: MessageSquare,
  ASSIGNED_TO_YOU: Hand,
  TAKEN_OVER: UserRoundCheck,
};

const STATUS_TEXT = { live: 'Live', connecting: 'Connecting…', offline: 'Offline' };

export function NotificationBell() {
  const { notifications, unreadCount, status, markAllRead, markRead, clear } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications';

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} title="Notifications" className="relative">
          <Bell />
          {unreadCount > 0 && (
            <span
              data-testid="unread-count"
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          // Keep focus on the bell instead of ringing the first button.
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="z-50 w-[min(24rem,calc(100vw-1rem))] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <div className="flex items-start justify-between gap-2 border-b px-4 py-3">
            <div className="min-w-0">
              <p className="font-semibold">Notifications</p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    status === 'live' ? 'bg-success' : status === 'offline' ? 'bg-destructive' : 'bg-warning',
                  )}
                />
                {STATUS_TEXT[status]} · cleared when you reload
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="sm" onClick={markAllRead} disabled={unreadCount === 0}>
                Mark all read
              </Button>
              <Button variant="ghost" size="sm" onClick={clear} disabled={notifications.length === 0}>
                Clear
              </Button>
            </div>
          </div>

          {notifications.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              Nothing yet. New customer messages and handovers show up here.
            </p>
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto">
              {notifications.map((notification) => {
                const Icon = ICONS[notification.kind];
                return (
                  <li key={notification.id}>
                    <Link
                      to={`/inbox/${notification.conversationId}`}
                      onClick={() => {
                        markRead(notification.id);
                        setIsOpen(false);
                      }}
                      className={cn(
                        'flex gap-3 px-4 py-3 outline-none hover:bg-accent focus-visible:bg-accent',
                        !notification.isRead && 'bg-primary/5',
                      )}
                    >
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm font-medium">{notification.title}</span>
                          {!notification.isRead && (
                            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                          )}
                        </span>
                        <span className="line-clamp-2 text-xs text-muted-foreground">{notification.body}</span>
                        <span className="mt-1 block text-[11px] text-muted-foreground">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function timeAgo(date: string) {
  const elapsed = formatElapsed(date);
  return elapsed === 'now' ? 'Just now' : `${elapsed} ago`;
}
