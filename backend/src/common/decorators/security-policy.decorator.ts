import { SetMetadata } from '@nestjs/common';
import {
  REQUIRE_ADMIN_MFA_KEY,
  REQUIRE_VERIFIED_ACCOUNT_KEY,
} from '../constants/app.constants';

export const RequireVerifiedAccount = (): ReturnType<typeof SetMetadata> =>
  SetMetadata(REQUIRE_VERIFIED_ACCOUNT_KEY, true);

export const RequireAdminMfa = (): ReturnType<typeof SetMetadata> =>
  SetMetadata(REQUIRE_ADMIN_MFA_KEY, true);
