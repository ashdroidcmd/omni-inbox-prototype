import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentUserData } from '../users/user.types';
import { OverviewService } from './overview.service';

/** Owners see every branch. Staff see their own branch and Unsorted. */
@Controller('overview')
export class OverviewController {
  constructor(private readonly overview: OverviewService) {}

  @Get()
  getOverview(@CurrentUser() user: CurrentUserData) {
    return this.overview.getOverview(user);
  }
}
