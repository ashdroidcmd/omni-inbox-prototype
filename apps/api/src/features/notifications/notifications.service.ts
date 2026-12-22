import { Injectable, MessageEvent } from '@nestjs/common';
import { Role } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { filter, interval, map, merge, Observable, Subject } from 'rxjs';
import { CurrentUserData } from '../users/user.types';

export type NotificationKind = 'NEW_MESSAGE' | 'ASSIGNED_TO_YOU' | 'TAKEN_OVER';

export interface Notification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  conversationId: string;
  createdAt: string;
}

/** Who should hear about it. Always within one business. */
interface Audience {
  tenantId: string;
  /** Exactly these people. */
  userIds?: string[];
  /** Everyone who can see a conversation in this branch (null is Unsorted). */
  branchId?: string | null;
  /** Everyone who can see any of these branches, such as before and after a move. */
  branchIds?: (string | null)[];
  /** Everyone in the business. */
  everyone?: boolean;
  /** Never tell people about their own actions. */
  exceptUserId?: string;
}

/**
 * MOCKUP: notifications live only in memory and only reach people who are
 * online now. Nothing is stored, so a reload starts with an empty list.
 * With more than one API server this would need Redis or Postgres LISTEN/NOTIFY.
 */
@Injectable()
export class NotificationsService {
  private readonly events = new Subject<{ audience: Audience; event: MessageEvent }>();

  /** A message for people to read: shown in the bell and as a toast. */
  publish(audience: Audience, notification: Omit<Notification, 'id' | 'createdAt'>) {
    const data: Notification = {
      ...notification,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.events.next({ audience, event: { type: 'notification', data } });
  }

  /**
   * "Something changed, fetch it again." Carries only the id, never the content,
   * so screens refresh at once instead of waiting for the next poll.
   */
  publishChange(audience: Audience, conversationId: string | null) {
    this.events.next({ audience, event: { type: 'change', data: { conversationId } } });
  }

  /** The server-sent event stream for one signed-in person. */
  streamFor(user: CurrentUserData): Observable<MessageEvent> {
    const notifications = this.events.pipe(
      filter(({ audience }) => isFor(user, audience)),
      map(({ event }) => event),
    );
    // A comment-like ping every 25 s keeps proxies from closing an idle stream.
    const heartbeat = interval(25_000).pipe(map(() => ({ type: 'ping', data: '' })));
    return merge(notifications, heartbeat);
  }
}

function isFor(user: CurrentUserData, audience: Audience) {
  if (audience.tenantId !== user.tenantId) return false;
  if (audience.exceptUserId === user.id) return false;
  if (audience.everyone) return true;
  if (audience.userIds) return audience.userIds.includes(user.id);
  const branchIds =
    audience.branchIds ?? (audience.branchId !== undefined ? [audience.branchId] : []);
  // Same rule as the inbox: owners see all, staff see their branch and Unsorted.
  return branchIds.some(
    (branchId) =>
      user.role.includes(Role.OWNER) || branchId === null || branchId === user.branchId,
  );
}
