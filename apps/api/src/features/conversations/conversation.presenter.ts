import { Prisma } from '@prisma/client';
import { getAvatarUrl, getFullName } from '../users/user.types';
import { isOverdue, needsCover } from './conversation.rules';

const PERSON_SELECT = {
  id: true,
  username: true,
  isAway: true,
  profile: { select: { firstName: true, lastName: true, jobTitle: true, avatarUpdatedAt: true } },
} satisfies Prisma.UserSelect;

export const SUMMARY_INCLUDE = {
  branch: { select: { id: true, name: true } },
  owner: { select: PERSON_SELECT },
  messages: { orderBy: { createdAt: 'desc' }, take: 1 },
} satisfies Prisma.ConversationInclude;

export const DETAIL_INCLUDE = {
  branch: { select: { id: true, name: true } },
  owner: { select: PERSON_SELECT },
  messages: { orderBy: { createdAt: 'asc' }, include: { sender: { select: PERSON_SELECT } } },
  activities: { orderBy: { createdAt: 'desc' }, include: { user: { select: PERSON_SELECT } } },
} satisfies Prisma.ConversationInclude;

type SummaryRow = Prisma.ConversationGetPayload<{ include: typeof SUMMARY_INCLUDE }>;
type DetailRow = Prisma.ConversationGetPayload<{ include: typeof DETAIL_INCLUDE }>;

function toBase({ owner, ...conversation }: Omit<SummaryRow, 'messages'>) {
  return {
    id: conversation.id,
    customerName: conversation.customerName,
    customerHandle: conversation.customerHandle,
    channel: conversation.channel,
    status: conversation.status,
    waitingSince: conversation.waitingSince,
    lastMessageAt: conversation.lastMessageAt,
    createdAt: conversation.createdAt,
    branch: conversation.branch,
    owner: owner && {
      id: owner.id,
      name: getFullName(owner),
      isAway: owner.isAway,
      avatarUrl: getAvatarUrl(owner),
    },
    isOverdue: isOverdue(conversation),
    needsCover: needsCover({ status: conversation.status, owner }),
  };
}

export function toSummary({ messages: [lastMessage], ...conversation }: SummaryRow) {
  return {
    ...toBase(conversation),
    lastMessage: lastMessage && { body: lastMessage.body, direction: lastMessage.direction },
  };
}

export function toDetail({ messages, activities, ...conversation }: DetailRow) {
  return {
    ...toBase(conversation),
    messages: messages.map(({ sender, id, direction, body, createdAt }) => ({
      id,
      direction,
      body,
      createdAt,
      senderName: sender ? getFullName(sender) : null,
      senderAvatarUrl: sender ? getAvatarUrl(sender) : null,
      senderJobTitle: sender?.profile?.jobTitle ?? null,
    })),
    activities: activities.map(({ user, id, type, detail, createdAt }) => ({
      id,
      type,
      detail,
      createdAt,
      userName: user ? getFullName(user) : null,
    })),
  };
}
