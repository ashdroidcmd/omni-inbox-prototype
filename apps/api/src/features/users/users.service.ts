import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as argon from 'argon2';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CurrentUserData, PUBLIC_USER_SELECT } from './user.types';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  findStaff(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId, isActive: true, role: { has: Role.STAFF } },
      select: PUBLIC_USER_SELECT,
      orderBy: [{ branch: { name: 'asc' } }, { username: 'asc' }],
    });
  }

  /** Every account in the business, including owners and turned-off accounts. */
  findAll(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      select: { ...PUBLIC_USER_SELECT, createdAt: true },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async create(owner: CurrentUserData, input: CreateUserDto) {
    const { tenantId } = owner;
    // Owners see every branch, so they never belong to one. Staff must.
    const branchId = input.role === Role.OWNER ? null : input.branchId;
    if (input.role === Role.STAFF) {
      if (!branchId) throw new BadRequestException('Choose a branch for staff.');
      const branch = await this.prisma.branch.findFirst({ where: { id: branchId, tenantId } });
      if (!branch) throw new BadRequestException('That branch does not exist.');
    }

    try {
      return await this.prisma.user.create({
        data: {
          tenantId,
          branchId,
          username: input.username,
          email: input.email,
          hashedPassword: await argon.hash(input.password),
          role: [input.role],
          profile: { create: { firstName: input.firstName, lastName: input.lastName } },
        },
        select: PUBLIC_USER_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('That username or email is already used in this workspace.');
      }
      throw error;
    }
  }

  async setActive(owner: CurrentUserData, userId: string, isActive: boolean) {
    if (userId === owner.id && !isActive) {
      throw new BadRequestException('You cannot turn off your own account.');
    }
    const { count } = await this.prisma.user.updateMany({
      where: { id: userId, tenantId: owner.tenantId },
      data: { isActive },
    });
    if (count === 0) throw new NotFoundException('That user does not exist.');
    return this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PUBLIC_USER_SELECT });
  }

  async updateProfile(userId: string, input: UpdateProfileDto) {
    const { email, ...details } = input;
    const profile = {
      firstName: details.firstName,
      lastName: details.lastName,
      jobTitle: details.jobTitle ?? null,
      phone: details.phone ?? null,
    };
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { email, profile: { upsert: { create: profile, update: profile } } },
        select: PUBLIC_USER_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('That email is already used in this workspace.');
      }
      throw error;
    }
  }

  /** Stores the photo after checking its bytes really are the image type it claims. */
  async setAvatar(user: CurrentUserData, dataUrl: string) {
    const [, type, base64] = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(dataUrl) ?? [];
    const bytes = Buffer.from(base64 ?? '', 'base64');
    if (!type || !hasImageSignature(bytes, type)) {
      throw new BadRequestException('Choose a PNG, JPEG or WebP image.');
    }
    const avatar = { avatar: bytes, avatarType: type, avatarUpdatedAt: new Date() };
    // The photo is the only change, so a missing profile is created from the username.
    return this.prisma.user.update({
      where: { id: user.id },
      data: {
        profile: {
          upsert: {
            create: { firstName: user.username, lastName: '', ...avatar },
            update: avatar,
          },
        },
      },
      select: PUBLIC_USER_SELECT,
    });
  }

  async removeAvatar(userId: string) {
    await this.prisma.profile.updateMany({
      where: { userId },
      data: { avatar: null, avatarType: null, avatarUpdatedAt: null },
    });
    return this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PUBLIC_USER_SELECT });
  }

  /** Anyone in the same business can see a colleague's photo. */
  async getAvatar(tenantId: string, userId: string) {
    const profile = await this.prisma.profile.findFirst({
      where: { userId, user: { tenantId }, avatar: { not: null } },
      select: { avatar: true, avatarType: true },
    });
    if (!profile?.avatar || !profile.avatarType) throw new NotFoundException('No photo.');
    return { bytes: Buffer.from(profile.avatar), type: profile.avatarType };
  }

  async setAway(userId: string, isAway: boolean) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { isAway },
      select: PUBLIC_USER_SELECT,
    });
    // Teammates' "Needs cover" lists change with it.
    this.notifications.publishChange({ tenantId: user.tenantId, everyone: true }, null);
    return user;
  }
}

function hasImageSignature(bytes: Buffer, type: string) {
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/webp') {
    return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  }
  return false;
}
