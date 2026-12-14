import { Body, Controller, Get, Patch, Post, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../common';
import { ConsentService } from './consent.service';
import { RequestAccountDeletionDto, UpdateConsentDto } from './dto/consent.dto';

@ApiTags('Consent & Privacy')
@Controller({ path: 'consent', version: '1' })
export class ConsentController {
  constructor(private readonly consentService: ConsentService) {}

  @Public()
  @Get('policies')
  @ApiOperation({
    summary: 'List active terms, privacy, and consent policy versions',
  })
  @ApiOkResponse({ description: 'Active consent policy versions retrieved' })
  async getPolicies() {
    return this.consentService.listActivePolicies();
  }

  @ApiBearerAuth('JWT-auth')
  @RequirePermissions('consent.manage_own')
  @Get('me')
  @ApiOperation({
    summary: 'Get authenticated user consent acceptance history',
  })
  @ApiOkResponse({ description: 'User consent history retrieved' })
  async getMyConsents(@CurrentUser() user: AuthenticatedUser) {
    return this.consentService.getUserConsentHistory(user.userId);
  }

  @ApiBearerAuth('JWT-auth')
  @RequirePermissions('consent.manage_own')
  @Patch('me')
  @ApiOperation({ summary: 'Update or withdraw optional user consent' })
  @ApiOkResponse({ description: 'User consent updated' })
  async updateMyConsent(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateConsentDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.consentService.updateOptionalConsent(
      user.userId,
      user.role,
      dto,
      {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId,
      },
    );
  }

  @ApiBearerAuth('JWT-auth')
  @RequirePermissions('account.deletion.request_own')
  @Post('deletion-request')
  @ApiOperation({
    summary: 'Submit an account deletion request with identity confirmation',
  })
  @ApiOkResponse({ description: 'Account deletion request recorded' })
  async requestDeletion(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestAccountDeletionDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.consentService.requestAccountDeletion(user.userId, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }
}
