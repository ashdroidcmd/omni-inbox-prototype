import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES = 'roles';

/** Limits a route to users who have at least one of these roles. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);
