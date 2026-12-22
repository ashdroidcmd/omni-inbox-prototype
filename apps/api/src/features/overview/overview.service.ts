import { Injectable } from '@nestjs/common';
import { Channel, ConversationStatus, Role } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { isOverdue, needsCover, visibleTo } from '../conversations/conversation.rules';
import { CurrentUserData, getAvatarUrl, getFullName } from '../users/user.types';

@Injectable()
export class OverviewService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(user: CurrentUserData) {
    const { tenantId } = user;
    // Staff get the same slice of the business they see in the inbox: their own branch.
    // `null` matches no branch row, so staff without a branch see only Unsorted.
    const onlyBranch = user.role.includes(Role.OWNER) ? undefined : user.branchId;
    const [branches, staff, conversations] = await Promise.all([
      this.prisma.branch.findMany({
        where: { tenantId, ...(onlyBranch !== undefined && { id: onlyBranch ?? '' }) },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.user.findMany({
        where: {
          tenantId,
          isActive: true,
          role: { has: Role.STAFF },
          ...(onlyBranch !== undefined && { branchId: onlyBranch }),
        },
        include: { profile: true, branch: true },
        orderBy: [{ branch: { name: 'asc' } }, { username: 'asc' }],
      }),
      this.prisma.conversation.findMany({
        where: visibleTo(user),
        include: { owner: { select: { isAway: true } } },
      }),
    ]);
    const open = conversations.filter(({ status }) => status !== ConversationStatus.RESOLVED);

    return {
      totals: countWork(conversations),
      branches: [...branches, { id: null, name: 'Unsorted' }].map((branch) => ({
        ...branch,
        ...countWork(conversations.filter(({ branchId }) => branchId === branch.id)),
      })),
      channels: Object.values(Channel).map((channel) => ({
        channel,
        open: open.filter((conversation) => conversation.channel === channel).length,
      })),
      staff: staff.map((person) => {
        const owned = open.filter(({ ownerId }) => ownerId === person.id);
        return {
          id: person.id,
          name: getFullName(person),
          avatarUrl: getAvatarUrl(person),
          branchName: person.branch?.name ?? null,
          isAway: person.isAway,
          open: owned.length,
          waitingForReply: owned.filter(({ waitingSince }) => waitingSince).length,
        };
      }),
    };
  }
}

interface WorkItem {
  status: ConversationStatus;
  ownerId: string | null;
  owner: { isAway: boolean } | null;
  waitingSince: Date | null;
  firstReplyAt: Date | null;
  createdAt: Date;
}

function countWork(conversations: WorkItem[]) {
  const open = conversations.filter(({ status }) => status !== ConversationStatus.RESOLVED);
  const firstReplyMinutes = conversations.flatMap(({ firstReplyAt, createdAt }) =>
    firstReplyAt ? [(firstReplyAt.getTime() - createdAt.getTime()) / 60_000] : [],
  );

  return {
    open: open.length,
    unclaimed: open.filter(({ ownerId }) => !ownerId).length,
    overdue: open.filter(isOverdue).length,
    needsCover: open.filter(needsCover).length,
    medianFirstReplyMinutes: median(firstReplyMinutes),
  };
}

/** The median, so that one very slow reply does not distort the figure. */
function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const value =
    sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return Math.round(value);
}
