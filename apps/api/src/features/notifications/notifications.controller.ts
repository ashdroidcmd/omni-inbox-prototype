import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { Observable } from 'rxjs';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentUserData } from '../users/user.types';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  /** Open with `new EventSource('/api/notifications/stream')`. Uses the session cookie. */
  @Sse('stream')
  stream(@CurrentUser() user: CurrentUserData): Observable<MessageEvent> {
    return this.notifications.streamFor(user);
  }
}
