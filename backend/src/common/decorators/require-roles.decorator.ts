import { SetMetadata } from '@nestjs/common';
import { REQUIRED_ROLES_KEY } from '../constants/app.constants';
import type { UserRoleCode } from '../enums/error-code.enum';

export const RequireRoles = (
  ...roles: (UserRoleCode | 'STUDENT' | 'ADMIN' | 'COUNSELOR')[]
): ReturnType<typeof SetMetadata> => SetMetadata(REQUIRED_ROLES_KEY, roles);
