import { ConversationStatus, Prisma, Role } from '@prisma/client';
import { CurrentUserData } from '../users/user.types';

/** How long a customer may wait before the enquiry counts as overdue. */
export const OVERDUE_AFTER_MINUTES = 60;

export function isOverdue({ waitingSince }: { waitingSince: Date | null }) {
  if (!waitingSince) return false;
  return Date.now() - waitingSince.getTime() > OVERDUE_AFTER_MINUTES * 60_000;
}

/** The person handling it is away, so a teammate should take over. */
export function needsCover(conversation: {
  status: ConversationStatus;
  owner: { isAway: boolean } | null;
}) {
  return conversation.status !== ConversationStatus.RESOLVED && Boolean(conversation.owner?.isAway);
}

/**
 * The owner sees their whole business. Staff see their own branch plus Unsorted.
 * Nobody ever sees another tenant's conversations.
 */
export function visibleTo(user: CurrentUserData): Prisma.ConversationWhereInput {
  const { tenantId, branchId } = user;
  if (user.role.includes(Role.OWNER)) return { tenantId };
  return { tenantId, OR: [{ branchId }, { branchId: null }] };
}
