import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUserData } from '../users/user.types';
import { ConversationsService } from './conversations.service';
import { AssignDto, MoveDto, TextDto } from './dto/conversation.dto';
import { InboxQueryDto } from './dto/inbox-query.dto';

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get()
  findAll(@CurrentUser() user: CurrentUserData) {
    return this.conversations.findAll(user);
  }

  /** Declared before `:id`, so "inbox" is never read as an enquiry id. */
  @Get('inbox')
  findPage(@CurrentUser() user: CurrentUserData, @Query() query: InboxQueryDto) {
    return this.conversations.findPage(user, query);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.conversations.findOne(id, user);
  }

  @Post(':id/claim')
  @HttpCode(200)
  @Roles(Role.STAFF)
  claim(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.conversations.claim(id, user);
  }

  @Post(':id/reply')
  @HttpCode(200)
  @Roles(Role.STAFF)
  reply(@Param('id') id: string, @CurrentUser() user: CurrentUserData, @Body() { body }: TextDto) {
    return this.conversations.reply(id, user, body);
  }

  @Post(':id/take-over')
  @HttpCode(200)
  @Roles(Role.STAFF)
  takeOver(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.conversations.takeOver(id, user);
  }

  @Post(':id/resolve')
  @HttpCode(200)
  @Roles(Role.STAFF)
  resolve(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.conversations.resolve(id, user);
  }

  @Post(':id/assign')
  @HttpCode(200)
  @Roles(Role.OWNER)
  assign(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body() { userId }: AssignDto,
  ) {
    return this.conversations.assign(id, user, userId);
  }

  /** Returns nothing: staff can no longer see an enquiry they sent elsewhere. */
  @Post(':id/move')
  @HttpCode(204)
  move(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body() { branchId }: MoveDto,
  ) {
    return this.conversations.move(id, user, branchId);
  }

  @Post(':id/notes')
  @HttpCode(200)
  addNote(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body() { body }: TextDto,
  ) {
    return this.conversations.addNote(id, user, body);
  }
}
