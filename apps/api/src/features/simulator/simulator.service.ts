import { BadRequestException, Injectable } from '@nestjs/common';
import { ActivityType, ConversationStatus, MessageDirection } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { seedConversations } from '../../database/seed';
import { SimulateMessageDto } from './dto/simulate-message.dto';

/**
 * Stands in for the real channels. In production, a webhook for each channel
 * would call the same `receiveMessage` steps, and would find the tenant from
 * the connected account that received the message.
 */
@Injectable()
export class SimulatorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async receiveMessage(tenantId: string, input: SimulateMessageDto) {
    const { channel, customerHandle, customerName, branchId, body } = input;
    const now = new Date();

    if (branchId) {
      const branch = await this.prisma.branch.findUnique({ where: { id: branchId, tenantId } });
      if (!branch) throw new BadRequestException('Choose a branch.');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // The same customer on the same channel always continues the same thread.
      const { id } = await tx.conversation.upsert({
        where: { tenantId_channel_customerHandle: { tenantId, channel, customerHandle } },
        create: { tenantId, channel, customerHandle, customerName, branchId },
        update: { customerName },
      });

      const reopened = await tx.conversation.updateMany({
        where: { id, status: ConversationStatus.RESOLVED },
        data: { status: ConversationStatus.ASSIGNED },
      });
      if (reopened.count > 0) {
        await tx.activity.create({
          data: { tenantId, conversationId: id, type: ActivityType.REOPENED },
        });
      }

      // It is the staff's turn again.
      await tx.conversation.updateMany({
        where: { id, status: ConversationStatus.WAITING_ON_CUSTOMER },
        data: { status: ConversationStatus.ASSIGNED },
      });
      // Keep the original time if the customer was already waiting.
      await tx.conversation.updateMany({
        where: { id, waitingSince: null },
        data: { waitingSince: now },
      });
      await tx.conversation.update({ where: { id }, data: { lastMessageAt: now } });
      await tx.message.create({
        data: {
          tenantId,
          conversationId: id,
          direction: MessageDirection.INBOUND,
          body,
          createdAt: now,
        },
      });

      return { conversationId: id };
    });

    // Tell whoever can see it. A continuing thread keeps its own branch.
    const conversation = await this.prisma.conversation.findUniqueOrThrow({
      where: { id: result.conversationId },
      select: { branchId: true, customerName: true },
    });
    this.notifications.publishChange(
      { tenantId, branchId: conversation.branchId },
      result.conversationId,
    );
    this.notifications.publish(
      { tenantId, branchId: conversation.branchId },
      {
        kind: 'NEW_MESSAGE',
        title: `New message from ${conversation.customerName}`,
        body: body.length > 120 ? `${body.slice(0, 117)}…` : body,
        conversationId: result.conversationId,
      },
    );
    return result;
  }

  async reset(tenantId: string) {
    await seedConversations(this.prisma, tenantId);
    this.notifications.publishChange({ tenantId, everyone: true }, null);
  }
}
