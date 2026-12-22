import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CurrentUserData } from '../../features/users/user.types';

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): CurrentUserData =>
    context.switchToHttp().getRequest().user,
);
