import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  IS_PUBLIC_KEY,
  REQUIRE_VERIFIED_ACCOUNT_KEY,
} from '../constants/app.constants';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';

@Injectable()
export class AccountStatusGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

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

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    if (!user) {
      throw new AppException('Authentication required', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.UNAUTHORIZED,
      });
    }

    switch (user.accountStatus) {
      case 'ACTIVE':
        break;
      case 'PENDING_VERIFICATION':
        throw new AppException(
          'Account verification is required before accessing this resource',
          {
            statusCode: HttpStatus.FORBIDDEN,
            code: ErrorCode.ACCOUNT_UNVERIFIED,
          },
        );
      case 'SUSPENDED':
        throw new AppException('Your account has been suspended', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCOUNT_SUSPENDED,
        });
      case 'DEACTIVATED':
        throw new AppException('Your account is deactivated', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCOUNT_DEACTIVATED,
        });
      case 'DELETION_PENDING':
        throw new AppException('Account deletion is pending', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCOUNT_DELETION_PENDING,
        });
      default:
        throw new AppException('Account is not active', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        });
    }

    const requireVerified = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_VERIFIED_ACCOUNT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requireVerified && !user.mobileVerified && !user.emailVerified) {
      throw new AppException('Verified account required', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.ACCOUNT_UNVERIFIED,
      });
    }

    return true;
  }
}
