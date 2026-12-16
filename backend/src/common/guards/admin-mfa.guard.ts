import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { appConfig } from '../../config/app.config';
import {
  IS_PUBLIC_KEY,
  REQUIRE_ADMIN_MFA_KEY,
} from '../constants/app.constants';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';

@Injectable()
export class AdminMfaGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requireMfa = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_ADMIN_MFA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requireMfa) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    if (!user || user.role !== 'ADMIN') {
      throw new AppException(
        'You do not have permission to perform this action',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        },
      );
    }

    if (user.mfaEnabled && !user.mfaVerifiedInSession) {
      throw new AppException(
        'Multi-factor authentication verification is required for this session',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.MFA_REQUIRED,
        },
      );
    }

    if (!user.mfaEnabled && this.appCfg.nodeEnv === 'production') {
      throw new AppException(
        'Administrator MFA enrolment is mandatory in production before accessing administrative resources',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.MFA_ENROLMENT_REQUIRED,
        },
      );
    }

    return true;
  }
}
