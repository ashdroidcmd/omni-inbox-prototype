import { ConversationStatus, MessageDirection, Prisma, PrismaClient } from '@prisma/client';
import { DEMO_TENANTS } from './demo';
import { DemoConversation } from './demo/types';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

/** Creates or updates every demo business with its branches and users. */
export async function seedTenants(prisma: PrismaClient, hashedPassword: string) {
  for (const { id: tenantId, name, slug, branches, users } of DEMO_TENANTS) {
    await prisma.tenant.upsert({
      where: { id: tenantId },
      update: { name, slug },
      create: { id: tenantId, name, slug },
    });

    for (const branch of branches) {
      const data = { ...branch, tenantId };
      await prisma.branch.upsert({ where: { id: branch.id }, update: data, create: data });
    }

    for (const { firstName, lastName, role, ...user } of users) {
      const data = {
        ...user,
        tenantId,
        email: `${user.username}@${slug}.example`,
        role: [role],
        hashedPassword,
      };
      await prisma.user.upsert({
        where: { id: user.id },
        update: data,
        create: { ...data, profile: { create: { firstName, lastName } } },
      });
    }
  }
}

/** Puts one business back to its original demo conversations. Others are untouched. */
export async function seedConversations(prisma: PrismaClient, tenantId: string) {
  const tenant = DEMO_TENANTS.find(({ id }) => id === tenantId);
  if (!tenant) throw new Error(`${tenantId} is not a demo tenant.`);

  await prisma.$transaction([
    prisma.conversation.deleteMany({ where: { tenantId } }),
    ...tenant.users.map(({ id, isAway }) =>
      prisma.user.update({ where: { id, tenantId }, data: { isAway } }),
    ),
    ...tenant.conversations.map((demo) =>
      prisma.conversation.create({ data: { ...toCreateInput(demo), tenantId } }),
    ),
  ]);
}

function toCreateInput(
  demo: DemoConversation,
): Omit<Prisma.ConversationUncheckedCreateInput, 'tenantId'> {
  const { messages, activities = [], resolved, ...conversation } = demo;
  const firstReply = messages.find((message) => message.from);
  const lastMessage = messages[messages.length - 1];

  // The oldest customer message that nobody has replied to yet.
  const lastReplyIndex = messages.findLastIndex((message) => message.from);
  const oldestUnanswered = messages[lastReplyIndex + 1];

  return {
    ...conversation,
    status: getStatus(demo, Boolean(oldestUnanswered)),
    createdAt: minutesAgo(messages[0].minutesAgo),
    lastMessageAt: minutesAgo(lastMessage.minutesAgo),
    firstReplyAt: firstReply ? minutesAgo(firstReply.minutesAgo) : null,
    waitingSince: oldestUnanswered && !resolved ? minutesAgo(oldestUnanswered.minutesAgo) : null,
    messages: {
      create: messages.map((message) => ({
        body: message.body,
        direction: message.from ? MessageDirection.OUTBOUND : MessageDirection.INBOUND,
        senderId: message.from,
        createdAt: minutesAgo(message.minutesAgo),
      })),
    },
    activities: {
      create: activities.map(({ minutesAgo: age, ...activity }) => ({
        ...activity,
        createdAt: minutesAgo(age),
      })),
    },
  };
}

function getStatus(demo: DemoConversation, isUnanswered: boolean): ConversationStatus {
  if (demo.resolved) return ConversationStatus.RESOLVED;
  if (!demo.ownerId) return ConversationStatus.NEW;
  return isUnanswered ? ConversationStatus.ASSIGNED : ConversationStatus.WAITING_ON_CUSTOMER;
}
