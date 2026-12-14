import { SetMetadata } from '@nestjs/common';
import { SKIP_RESPONSE_WRAP_KEY } from '../constants/app.constants';

export const SkipResponseWrap = (): ReturnType<typeof SetMetadata> =>
  SetMetadata(SKIP_RESPONSE_WRAP_KEY, true);
