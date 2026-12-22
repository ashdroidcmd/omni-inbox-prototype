import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActivityType, ConversationStatus, MessageDirection, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CurrentUserData, getFullName } from '../users/user.types';
import { DETAIL_INCLUDE, SUMMARY_INCLUDE, toDetail, toSummary } from './conversation.presenter';
import { OVERDUE_AFTER_MINUTES, visibleTo } from './conversation.rules';
import { INBOX_VIEWS, InboxQueryDto, InboxView } from './dto/inbox-query.dto';

/**
 * The rule behind this whole feature: a conversation has one owner, and only
 * that person can reply.
 *
 * Each ownership change puts the expected current owner in the update's WHERE
 * clause. If someone else got there first, no row matches and the request is
 * refused, even when two requests arrive at the same moment.
 *
 * Every query also includes the tenant, so one business can never reach
 * another's conversations, even with a correct id.
 */
@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async findAll(user: CurrentUserData) {
    const conversations = await this.prisma.conversation.findMany({
      where: visibleTo(user),
      include: SUMMARY_INCLUDE,
      // Longest-waiting customers first, then the most recent activity.
      orderBy: [{ waitingSince: { sort: 'asc', nulls: 'last' } }, { lastMessageAt: 'desc' }],
    });
    return conversations.map(toSummary);
  }

  /**
   * One page of the inbox, with every filter applied in the database, plus how
   * many enquiries each view holds so the tabs can show their counts.
   */
  async findPage(user: CurrentUserData, query: InboxQueryDto) {
    const { view, channel, branch, search, offset, limit } = query;
    const filters: Prisma.ConversationWhereInput[] = [visibleTo(user)];
    if (channel) filters.push({ channel });
    if (branch) filters.push({ branchId: branch === 'unsorted' ? null : branch });
    if (search) {
      // LIKE treats % and _ as wildcards, so a search for "%" would match everything.
      const literal = search.replace(/[\\%_]/g, (character) => `\\${character}`);
      const contains = { contains: literal, mode: 'insensitive' as const };
      filters.push({
        OR: [
          { customerName: contains },
          { customerHandle: contains },
          { messages: { some: { body: contains } } },
        ],
      });
    }
    const inView = (name: InboxView): Prisma.ConversationWhereInput => ({
      AND: [...filters, viewFilter(name, user.id)],
    });

    const [rows, ...counts] = await Promise.all([
      this.prisma.conversation.findMany({
        where: inView(view),
        include: SUMMARY_INCLUDE,
        orderBy: [
          { waitingSince: { sort: 'asc', nulls: 'last' } },
          { lastMessageAt: 'desc' },
          // A fixed last key, so pages never repeat or skip a row with equal times.
          { id: 'asc' },
        ],
        skip: offset,
        // One extra row tells us whether another page exists.
        take: limit + 1,
      }),
      ...INBOX_VIEWS.map((name) => this.prisma.conversation.count({ where: inView(name) })),
    ]);

    return {
      items: rows.slice(0, limit).map(toSummary),
      nextOffset: rows.length > limit ? offset + limit : null,
      counts: Object.fromEntries(INBOX_VIEWS.map((name, index) => [name, counts[index]])),
    };
  }

  async findOne(id: string, user: CurrentUserData) {
    return toDetail(await this.getVisible(id, user));
  }

  async claim(id: string, user: CurrentUserData) {
    const before = await this.getVisible(id, user);
    // A double click or a retry: it is already theirs, so there is nothing to do.
    if (before.ownerId === user.id) return toDetail(before);

    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.conversation.updateMany({
        where: { id, ownerId: null, ...visibleTo(user) },
        // Claiming an Unsorted enquiry also brings it into the staff member's branch.
        data: { ownerId: user.id, branchId: user.branchId, status: ConversationStatus.ASSIGNED },
      });
      if (claimed.count === 0) {
        // Two clicks at the same moment: if this person's other request won, that's fine.
        const current = await tx.conversation.findUnique({ where: { id }, select: { ownerId: true } });
        if (current?.ownerId === user.id) return;
        await this.throwAlreadyHandled(id);
      }
      await this.log(tx, id, user, ActivityType.CLAIMED);
    });

    this.announce(user, id, before.branchId, user.branchId);
    return this.findOne(id, user);
  }

  async reply(id: string, user: CurrentUserData, body: string) {
    const { firstReplyAt, branchId } = await this.getVisible(id, user);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.conversation.updateMany({
        where: { id, tenantId: user.tenantId, ownerId: user.id },
        data: {
          status: ConversationStatus.WAITING_ON_CUSTOMER,
          waitingSince: null,
          lastMessageAt: now,
          firstReplyAt: firstReplyAt ?? now,
        },
      });
      if (updated.count === 0) await this.throwAlreadyHandled(id);

      await tx.message.create({
        data: {
          tenantId: user.tenantId,
          conversationId: id,
          senderId: user.id,
          direction: MessageDirection.OUTBOUND,
          body,
          createdAt: now,
        },
      });
    });

    this.announce(user, id, branchId);
    return this.findOne(id, user);
  }

  /** Lets a teammate cover for someone who is away. */
  async takeOver(id: string, user: CurrentUserData) {
    const { owner, customerName, branchId } = await this.getVisible(id, user);
    if (!owner) throw new ConflictException('Nobody is handling this yet. Claim it instead.');
    if (owner.id === user.id) throw new ConflictException('You are already handling this.');
    if (!owner.isAway) {
      throw new ConflictException(
        `${getFullName(owner)} is not away, so this can't be taken over.`,
      );
    }

    await this.updateIfOwnedBy(
      id,
      owner.id,
      user,
      ActivityType.TAKEN_OVER,
      {
        ownerId: user.id,
      },
      getFullName(owner),
    );
    this.announce(user, id, branchId);
    this.notifications.publish(
      { tenantId: user.tenantId, userIds: [owner.id] },
      {
        kind: 'TAKEN_OVER',
        title: `${getFullName(user)} took over ${customerName}`,
        body: 'They are covering this enquiry while you are away.',
        conversationId: id,
      },
    );
    return this.findOne(id, user);
  }

  /** Lets the business owner hand an enquiry to anyone, in any branch. */
  async assign(id: string, user: CurrentUserData, assigneeId: string) {
    const conversation = await this.getVisible(id, user);
    this.assertNotResolved(conversation.status);

    const assignee = await this.prisma.user.findFirst({
      where: {
        id: assigneeId,
        tenantId: user.tenantId,
        isActive: true,
        role: { has: Role.STAFF },
      },
      include: { profile: true },
    });
    if (!assignee) throw new BadRequestException('Choose a staff member.');
    if (assignee.isAway) throw new ConflictException(`${getFullName(assignee)} is away.`);

    const status =
      conversation.status === ConversationStatus.NEW
        ? ConversationStatus.ASSIGNED
        : conversation.status;
    await this.updateIfOwnedBy(
      id,
      conversation.ownerId,
      user,
      ActivityType.ASSIGNED,
      {
        ownerId: assignee.id,
        branchId: assignee.branchId,
        status,
      },
      getFullName(assignee),
    );
    this.announce(user, id, conversation.branchId, assignee.branchId);
    this.notifications.publish(
      { tenantId: user.tenantId, userIds: [assignee.id], exceptUserId: user.id },
      {
        kind: 'ASSIGNED_TO_YOU',
        title: `${getFullName(user)} assigned you ${conversation.customerName}`,
        body: 'Only you can reply to this enquiry now.',
        conversationId: id,
      },
    );
    return this.findOne(id, user);
  }

  /** Sends an unclaimed enquiry to a branch, usually from Unsorted. */
  async move(id: string, user: CurrentUserData, branchId: string) {
    const before = await this.getVisible(id, user);
    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId, tenantId: user.tenantId },
    });
    if (!branch) throw new BadRequestException('Choose a branch.');

    await this.updateIfOwnedBy(id, null, user, ActivityType.MOVED, { branchId }, branch.name);
    this.announce(user, id, before.branchId, branchId);
  }

  async addNote(id: string, user: CurrentUserData, body: string) {
    const { branchId } = await this.getVisible(id, user);
    await this.log(this.prisma, id, user, ActivityType.NOTE, body);
    this.announce(user, id, branchId);
    return this.findOne(id, user);
  }

  async resolve(id: string, user: CurrentUserData) {
    const { status, branchId } = await this.getVisible(id, user);
    this.assertNotResolved(status);

    await this.updateIfOwnedBy(id, user.id, user, ActivityType.RESOLVED, {
      status: ConversationStatus.RESOLVED,
      waitingSince: null,
    });
    this.announce(user, id, branchId);
    return this.findOne(id, user);
  }

  /**
   * Tells every open screen that can see the enquiry, before or after the change,
   * to fetch it again. Sent after the transaction, so they never read old data.
   */
  private announce(user: CurrentUserData, id: string, ...branchIds: (string | null)[]) {
    this.notifications.publishChange({ tenantId: user.tenantId, branchIds }, id);
  }

  /** Applies a change only if the conversation still belongs to `expectedOwnerId`. */
  private async updateIfOwnedBy(
    id: string,
    expectedOwnerId: string | null,
    user: CurrentUserData,
    type: ActivityType,
    data: Prisma.ConversationUncheckedUpdateManyInput,
    detail?: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.conversation.updateMany({
        where: { id, tenantId: user.tenantId, ownerId: expectedOwnerId },
        data,
      });
      if (updated.count === 0) await this.throwAlreadyHandled(id);
      await this.log(tx, id, user, type, detail);
    });
  }

  private async getVisible(id: string, user: CurrentUserData) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, ...visibleTo(user) },
      include: DETAIL_INCLUDE,
    });
    if (!conversation) throw new NotFoundException('This enquiry was not found in your branch.');
    return conversation;
  }

  private assertNotResolved(status: ConversationStatus) {
    if (status === ConversationStatus.RESOLVED) {
      throw new ConflictException('This enquiry is already resolved.');
    }
  }

  private async throwAlreadyHandled(id: string): Promise<never> {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: { owner: { include: { profile: true } } },
    });
    const owner = conversation?.owner;
    throw new ConflictException(
      owner ? `${getFullName(owner)} is handling this enquiry.` : 'Claim this enquiry first.',
    );
  }

  private log(
    db: Prisma.TransactionClient,
    conversationId: string,
    { id: userId, tenantId }: CurrentUserData,
    type: ActivityType,
    detail?: string,
  ) {
    return db.activity.create({ data: { tenantId, conversationId, userId, type, detail } });
  }
}

/** The database version of the inbox views. Keep in step with `isInView` in the web app. */
function viewFilter(view: InboxView, userId: string): Prisma.ConversationWhereInput {
  if (view === 'resolved') return { status: ConversationStatus.RESOLVED };
  const open = { status: { not: ConversationStatus.RESOLVED } };
  switch (view) {
    case 'open':
      return open;
    case 'mine':
      return { ...open, ownerId: userId };
    case 'unclaimed':
      return { ...open, ownerId: null };
    case 'overdue':
      return {
        ...open,
        waitingSince: { lt: new Date(Date.now() - OVERDUE_AFTER_MINUTES * 60_000) },
      };
    case 'cover':
      return { ...open, owner: { isAway: true } };
  }
}
