import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  ErrorCode,
  Public,
  REFRESH_TOKEN_COOKIE_NAME,
  RequirePermissions,
  RequireRoles,
} from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import {
  clearRefreshCookie,
  setRefreshCookie,
} from '../../infrastructure/security/cookie.util';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import {
  AdminLoginDto,
  AdminMfaConfirmDto,
  AdminMfaVerifyDto,
  ChangePasswordDto,
  CounselorLoginDto,
  ForgotPasswordDto,
  RefreshTokenDto,
  RegisterStudentDto,
  ResetPasswordDto,
  SendOtpDto,
  StudentLoginDto,
  StudentOtpLoginDto,
  VerifyEmailDto,
  VerifyOtpDto,
} from './dto/auth.dto';

@ApiTags('Authentication & Sessions')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('register/student')
  @ApiOperation({
    summary:
      'Register a new student account and dispatch mobile verification OTP',
  })
  @ApiCreatedResponse({
    description: 'Pending student account created and OTP dispatched',
  })
  async registerStudent(
    @Body() dto: RegisterStudentDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.registerStudent(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('otp/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send OTP to a registered Indian mobile number' })
  @ApiOkResponse({ description: 'OTP dispatch processed' })
  async sendOtp(
    @Body() dto: SendOtpDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.sendOtp(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('otp/resend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend OTP enforcing cooldown and send limits' })
  @ApiOkResponse({ description: 'OTP resend processed' })
  async resendOtp(
    @Body() dto: SendOtpDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.sendOtp(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify mobile OTP, activate student account, and create session',
  })
  @ApiOkResponse({ description: 'Account verified and authenticated' })
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.authService.verifyOtpAndActivate(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });

    const cookieCfg = this.authService.getCookieConfig();
    setRefreshCookie(res, result.tokens.refreshToken, {
      ...cookieCfg,
      maxAgeMs: result.tokens.refreshExpiresInMs,
    });

    return {
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresInSeconds: Math.floor(result.tokens.accessExpiresInMs / 1000),
      sessionId: result.tokens.sessionId,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('student/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Student login via email+password or mobile+password',
  })
  @ApiOkResponse({ description: 'Student authenticated successfully' })
  async studentLogin(
    @Body() dto: StudentLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.authService.loginStudentWithPassword(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });

    const cookieCfg = this.authService.getCookieConfig();
    setRefreshCookie(res, result.tokens.refreshToken, {
      ...cookieCfg,
      maxAgeMs: result.tokens.refreshExpiresInMs,
    });

    return {
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresInSeconds: Math.floor(result.tokens.accessExpiresInMs / 1000),
      sessionId: result.tokens.sessionId,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('counselor/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Counselor login via email and password',
  })
  @ApiOkResponse({ description: 'Counselor authenticated successfully' })
  async counselorLogin(
    @Body() dto: CounselorLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.authService.loginCounselorWithPassword(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });

    const cookieCfg = this.authService.getCookieConfig();
    setRefreshCookie(res, result.tokens.refreshToken, {
      ...cookieCfg,
      maxAgeMs: result.tokens.refreshExpiresInMs,
    });

    return {
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresInSeconds: Math.floor(result.tokens.accessExpiresInMs / 1000),
      sessionId: result.tokens.sessionId,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('student/login/otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Student login via mobile number and OTP' })
  @ApiOkResponse({ description: 'Student authenticated via OTP' })
  async studentOtpLogin(
    @Body() dto: StudentOtpLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.authService.loginStudentWithOtp(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });

    const cookieCfg = this.authService.getCookieConfig();
    setRefreshCookie(res, result.tokens.refreshToken, {
      ...cookieCfg,
      maxAgeMs: result.tokens.refreshExpiresInMs,
    });

    return {
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresInSeconds: Math.floor(result.tokens.accessExpiresInMs / 1000),
      sessionId: result.tokens.sessionId,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Administrator login (returns MFA challenge if MFA enabled; rejects non-admin accounts)',
  })
  @ApiOkResponse({ description: 'Admin login processed' })
  async adminLogin(
    @Body() dto: AdminLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.authService.loginAdmin(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });

    if (result.mfaRequired) {
      return result;
    }

    const cookieCfg = this.authService.getCookieConfig();
    setRefreshCookie(res, result.tokens.refreshToken, {
      ...cookieCfg,
      maxAgeMs: result.tokens.refreshExpiresInMs,
    });

    return {
      mfaRequired: false,
      mfaEnrolmentRequired: result.mfaEnrolmentRequired,
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresInSeconds: Math.floor(result.tokens.accessExpiresInMs / 1000),
      sessionId: result.tokens.sessionId,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('admin/mfa/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Verify administrator TOTP or single-use recovery code to complete login',
  })
  @ApiOkResponse({
    description: 'Administrator MFA verified and session created',
  })
  async verifyAdminMfa(
    @Body() dto: AdminMfaVerifyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.authService.verifyAdminMfa(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });

    const cookieCfg = this.authService.getCookieConfig();
    setRefreshCookie(res, result.tokens.refreshToken, {
      ...cookieCfg,
      maxAgeMs: result.tokens.refreshExpiresInMs,
    });

    return {
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresInSeconds: Math.floor(result.tokens.accessExpiresInMs / 1000),
      sessionId: result.tokens.sessionId,
      user: result.user,
    };
  }

  @ApiBearerAuth('JWT-auth')
  @RequireRoles('ADMIN')
  @Post('admin/mfa/enroll')
  @ApiOperation({
    summary: 'Initiate TOTP MFA enrolment for current administrator',
  })
  @ApiOkResponse({ description: 'TOTP secret and otpauth URI generated' })
  async enrollAdminMfa(
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.enrollAdminMfa(user.userId, correlationId);
  }

  @ApiBearerAuth('JWT-auth')
  @RequireRoles('ADMIN')
  @Post('admin/mfa/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Confirm TOTP code to enable administrator MFA and issue recovery codes',
  })
  @ApiOkResponse({
    description: 'MFA enabled and single-use recovery codes issued',
  })
  async confirmAdminMfa(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AdminMfaConfirmDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.confirmAdminMfa(
      user.userId,
      user.sessionId,
      dto.totpCode,
      correlationId,
    );
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Rotate refresh credential atomically using HttpOnly cookie or body token',
  })
  @ApiOkResponse({ description: 'Access and refresh credentials rotated' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const cookies = req.cookies as Record<string, string> | undefined;
    const rawRefreshToken =
      cookies?.[REFRESH_TOKEN_COOKIE_NAME] ?? dto.refreshToken;

    if (!rawRefreshToken) {
      throw new AppException('Refresh credential is required', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    const rotated = await this.sessionsService.rotateRefreshToken(
      rawRefreshToken,
      {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId,
      },
    );

    const cookieCfg = this.authService.getCookieConfig();
    setRefreshCookie(res, rotated.refreshToken, {
      ...cookieCfg,
      maxAgeMs: rotated.refreshExpiresInMs,
    });

    return {
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
      expiresInSeconds: Math.floor(rotated.accessExpiresInMs / 1000),
      sessionId: rotated.sessionId,
    };
  }

  @ApiBearerAuth('JWT-auth')
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke current session and clear refresh cookie' })
  @ApiOkResponse({ description: 'Logged out of current session' })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    await this.sessionsService.revokeSessionById(
      user.sessionId,
      user.userId,
      user.role,
      'User logout',
      correlationId,
    );

    clearRefreshCookie(res, this.authService.getCookieConfig());
    return { loggedOut: true };
  }

  @ApiBearerAuth('JWT-auth')
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke all active sessions across all devices' })
  @ApiOkResponse({ description: 'All active sessions revoked' })
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
    @CorrelationId() correlationId: string,
  ) {
    const revokedCount = await this.sessionsService.revokeAllUserSessions({
      userId: user.userId,
      actorId: user.userId,
      actorRole: user.role,
      reason: 'Logout from all devices',
      correlationId,
    });

    clearRefreshCookie(res, this.authService.getCookieConfig());
    return { revokedSessions: revokedCount };
  }

  @ApiBearerAuth('JWT-auth')
  @Post('email/send-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Send verification email to authenticated user email',
  })
  @ApiOkResponse({ description: 'Email verification processed' })
  async sendEmailVerification(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.sendEmailVerification(user.userId);
  }

  @Public()
  @Post('email/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify email address using single-use token' })
  @ApiOkResponse({ description: 'Email verified successfully' })
  async verifyEmail(
    @Body() dto: VerifyEmailDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.verifyEmail(dto, correlationId);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request password reset email (enumeration-safe)',
  })
  @ApiOkResponse({ description: 'Password reset request accepted' })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.forgotPassword(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset password using single-use token and revoke active sessions',
  })
  @ApiOkResponse({ description: 'Password reset completed' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.resetPassword(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }

  @ApiBearerAuth('JWT-auth')
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change password for authenticated user' })
  @ApiOkResponse({ description: 'Password updated successfully' })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.authService.changePassword(user.userId, user.sessionId, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }

  @ApiBearerAuth('JWT-auth')
  @RequirePermissions('profile.read_own')
  @Get('me')
  @ApiOperation({
    summary: 'Get sanitized summary for currently authenticated user',
  })
  @ApiOkResponse({ description: 'Authenticated user summary retrieved' })
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    const account = await this.usersService.findSanitizedAccountSummary(
      user.userId,
    );
    return {
      ...account,
      permissions: user.permissions,
      mfaVerifiedInSession: user.mfaVerifiedInSession,
    };
  }

  @ApiBearerAuth('JWT-auth')
  @RequirePermissions('sessions.read_own')
  @Get('sessions')
  @ApiOperation({ summary: 'List active and recent sessions for current user' })
  @ApiOkResponse({ description: 'User sessions retrieved' })
  async listMySessions(@CurrentUser() user: AuthenticatedUser) {
    return this.sessionsService.listUserSessions(user.userId, user.sessionId);
  }

  @ApiBearerAuth('JWT-auth')
  @RequirePermissions('sessions.revoke_own')
  @Delete('sessions/:id')
  @ApiOperation({ summary: 'Revoke a specific owned session' })
  @ApiOkResponse({ description: 'Session revoked' })
  async revokeMySession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
    @CorrelationId() correlationId: string,
  ) {
    await this.sessionsService.revokeOwnSession(
      user.userId,
      sessionId,
      correlationId,
    );
    return { revoked: true, sessionId };
  }
}
