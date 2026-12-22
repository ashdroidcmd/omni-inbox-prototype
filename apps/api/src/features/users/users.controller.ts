import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Res } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { SetActiveDto } from './dto/set-active.dto';
import { SetAvatarDto } from './dto/set-avatar.dto';
import { SetAwayDto } from './dto/set-away.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CurrentUserData } from './user.types';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(Role.OWNER)
  findAll(@CurrentUser() user: CurrentUserData) {
    return this.users.findAll(user.tenantId);
  }

  @Post()
  @Roles(Role.OWNER)
  create(@CurrentUser() user: CurrentUserData, @Body() input: CreateUserDto) {
    return this.users.create(user, input);
  }

  @Get('staff')
  @Roles(Role.OWNER)
  findStaff(@CurrentUser() user: CurrentUserData) {
    return this.users.findStaff(user.tenantId);
  }

  @Patch('me/away')
  setAway(@CurrentUser() user: CurrentUserData, @Body() { isAway }: SetAwayDto) {
    return this.users.setAway(user.id, isAway);
  }

  @Patch('me/profile')
  updateProfile(@CurrentUser() user: CurrentUserData, @Body() input: UpdateProfileDto) {
    return this.users.updateProfile(user.id, input);
  }

  @Put('me/avatar')
  setAvatar(@CurrentUser() user: CurrentUserData, @Body() { image }: SetAvatarDto) {
    return this.users.setAvatar(user, image);
  }

  @Delete('me/avatar')
  removeAvatar(@CurrentUser() user: CurrentUserData) {
    return this.users.removeAvatar(user.id);
  }

  @Get(':id/avatar')
  async getAvatar(
    @CurrentUser() user: CurrentUserData,
    @Param('id') id: string,
    @Res() response: Response,
  ) {
    const { bytes, type } = await this.users.getAvatar(user.tenantId, id);
    response
      .set({
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        // The URL has a version, so it can be kept for a long time.
        'Cache-Control': 'private, max-age=31536000, immutable',
      })
      .send(bytes);
  }

  @Patch(':id/active')
  @Roles(Role.OWNER)
  setActive(
    @CurrentUser() user: CurrentUserData,
    @Param('id') id: string,
    @Body() { isActive }: SetActiveDto,
  ) {
    return this.users.setActive(user, id, isActive);
  }
}
