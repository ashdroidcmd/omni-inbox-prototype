import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

export interface AppNotification {
  id: string;
  kind: 'NEW_MESSAGE' | 'ASSIGNED_TO_YOU' | 'TAKEN_OVER';
  title: string;
  body: string;
  conversationId: string;
  createdAt: string;
  isRead: boolean;
}

type Status = 'connecting' | 'live' | 'offline';

interface NotificationsContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  status: Status;
  markAllRead: () => void;
  markRead: (id: string) => void;
  clear: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);
const MAX_KEPT = 30;

/**
 * MOCKUP: listens to the server-sent event stream while the app is open.
 * The list is kept in memory only, so it is empty again after a reload.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [status, setStatus] = useState<Status>('connecting');

  useEffect(() => {
    // The browser reconnects by itself if the stream drops.
    const source = new EventSource('/api/notifications/stream');
    source.onopen = () => setStatus('live');
    source.onerror = () => setStatus(source.readyState === EventSource.CLOSED ? 'offline' : 'connecting');
    // "Something changed": fetch it again now instead of waiting for the next poll.
    source.addEventListener('change', () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['overview'] });
    });
    source.addEventListener('notification', (event) => {
      const notification = JSON.parse((event as MessageEvent<string>).data) as AppNotification;
      setNotifications((current) =>
        [{ ...notification, isRead: false }, ...current].slice(0, MAX_KEPT),
      );
      // Show the change at once instead of waiting for the next refresh.
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['overview'] });
      toast(notification.title, {
        description: notification.body,
        action: {
          label: 'Open',
          onClick: () => navigate(`/inbox/${notification.conversationId}`),
        },
      });
    });
    return () => source.close();
  }, [queryClient, navigate]);

  const markRead = useCallback(
    (id: string) =>
      setNotifications((current) => current.map((n) => (n.id === id ? { ...n, isRead: true } : n))),
    [],
  );
  const markAllRead = useCallback(
    () => setNotifications((current) => current.map((n) => ({ ...n, isRead: true }))),
    [],
  );
  const clear = useCallback(() => setNotifications([]), []);

  return (
    <NotificationsContext
      value={{
        notifications,
        unreadCount: notifications.filter(({ isRead }) => !isRead).length,
        status,
        markAllRead,
        markRead,
        clear,
      }}
    >
      {children}
    </NotificationsContext>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications must be used inside NotificationsProvider');
  return context;
}
