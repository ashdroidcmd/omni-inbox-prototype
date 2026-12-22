import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentUserData } from '../users/user.types';
import { SimulateMessageDto } from './dto/simulate-message.dto';
import { SimulatorService } from './simulator.service';

/** Demo only. Remove this feature once real channels are connected. */
@Controller('simulator')
export class SimulatorController {
  constructor(private readonly simulator: SimulatorService) {}

  @Post('messages')
  receiveMessage(@CurrentUser() user: CurrentUserData, @Body() input: SimulateMessageDto) {
    return this.simulator.receiveMessage(user.tenantId, input);
  }

  @Post('reset')
  @HttpCode(204)
  reset(@CurrentUser() user: CurrentUserData) {
    return this.simulator.reset(user.tenantId);
  }
}
