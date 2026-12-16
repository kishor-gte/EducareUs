import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type {
  AuthenticatedUser,
  JwtAccessPayload,
} from '../../../common/interfaces/authenticated-user.interface';
import { authConfig } from '../../../config/auth.config';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { PermissionsService } from '../../permissions/permissions.service';
import { SessionsService } from '../../sessions/sessions.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    @Inject(authConfig.KEY)
    cfg: ConfigType<typeof authConfig>,
    private readonly prisma: PrismaService,
    private readonly sessionsService: SessionsService,
    private readonly permissionsService: PermissionsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: cfg.jwtAccessSecret,
      issuer: cfg.jwtIssuer,
      audience: cfg.jwtAudience,
    });
  }

  async validate(payload: JwtAccessPayload): Promise<AuthenticatedUser> {
    if (
      payload.tokenType !== 'access' ||
      !payload.sub ||
      !payload.sid ||
      !payload.role
    ) {
      throw new AppException('Invalid access token', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    const isRevokedInCache = await this.sessionsService.isSessionRevokedInCache(
      payload.sid,
    );
    if (isRevokedInCache) {
      throw new AppException('Session has been revoked', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    const session = await this.prisma.userSession.findUnique({
      where: { id: payload.sid },
      include: {
        user: {
          include: {
            role: true,
          },
        },
      },
    });

    if (
      !session ||
      session.userId !== payload.sub ||
      session.status !== 'ACTIVE' ||
      session.expiresAt <= new Date()
    ) {
      throw new AppException('Session is invalid or has expired', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    const roleCode = session.user.role.code;
    if (
      !session.user.role.isActive ||
      (roleCode !== 'STUDENT' &&
        roleCode !== 'ADMIN' &&
        roleCode !== 'COUNSELOR')
    ) {
      throw new AppException('Invalid user role configuration', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.ACCESS_DENIED,
      });
    }

    const permissions =
      await this.permissionsService.getEffectivePermissionsForRole(roleCode);

    return {
      userId: session.user.id,
      sessionId: session.id,
      role: roleCode,
      accountStatus: session.user.accountStatus,
      mobileVerified: Boolean(session.user.mobileVerifiedAt),
      emailVerified: Boolean(session.user.emailVerifiedAt),
      mfaEnabled: session.user.mfaEnabled,
      mfaVerifiedInSession: Boolean(payload.mfaVerified),
      permissions,
    };
  }
}
