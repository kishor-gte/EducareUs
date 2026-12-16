import { createHmac } from 'node:crypto';
import {
  Controller,
  ForbiddenException,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CurrentUser,
  RequireRoles,
} from '../../common';
import { rtcConfig } from '../../config/rtc.config';
import { CallStateService } from './call-state.service';
import { PresenceService } from './presence.service';

export interface IceServerEntry {
  urls: string | string[];
  username?: string;
  credential?: string;
}

@ApiTags('Real-Time Calling')
@ApiBearerAuth('JWT-auth')
@RequireRoles('STUDENT', 'COUNSELOR')
@Controller({ path: 'calls', version: '1' })
export class CallsController {
  constructor(
    @Inject(rtcConfig.KEY)
    private readonly rtcCfg: ConfigType<typeof rtcConfig>,
    private readonly presenceService: PresenceService,
    private readonly callStateService: CallStateService,
  ) {}

  @Get('ice-servers')
  @ApiOperation({
    summary: 'Get STUN and short-lived ephemeral TURN ICE server credentials',
  })
  getIceServers(@CurrentUser() user: AuthenticatedUser) {
    const iceServers: IceServerEntry[] = [];

    if (this.rtcCfg.stunUrls.length > 0) {
      iceServers.push({ urls: this.rtcCfg.stunUrls });
    }

    if (this.rtcCfg.turnUrls.length > 0 && this.rtcCfg.turnStaticSecret) {
      const ttl = Math.max(60, this.rtcCfg.turnCredentialTtlSeconds || 3600);
      const expiry = Math.floor(Date.now() / 1000) + ttl;
      const username = `${expiry}:${user.userId}`;
      const credential = createHmac('sha1', this.rtcCfg.turnStaticSecret)
        .update(username)
        .digest('base64');

      iceServers.push({
        urls: this.rtcCfg.turnUrls,
        username,
        credential,
      });
    }

    return {
      iceServers,
      ringTimeoutSeconds: this.rtcCfg.callRingTimeoutSeconds,
      mediaConnectTimeoutSeconds: this.rtcCfg.callMediaConnectTimeoutSeconds,
      reconnectGraceSeconds: this.rtcCfg.callReconnectGraceSeconds,
    };
  }

  @Get('presence/:peerUserId')
  @ApiOperation({
    summary: 'Get real-time online/offline status for an authorized peer',
  })
  async getPeerPresence(
    @CurrentUser() user: AuthenticatedUser,
    @Param('peerUserId', ParseUUIDPipe) peerUserId: string,
  ) {
    const assignment = await this.callStateService.verifyAuthorizedPair(
      user.userId,
      peerUserId,
    );
    if (!assignment) {
      throw new ForbiddenException(
        'You are not authorized to view presence for this user.',
      );
    }

    const online = await this.presenceService.isUserOnline(peerUserId);
    const activeCallId =
      await this.callStateService.getActiveCallIdForUser(peerUserId);

    return {
      userId: peerUserId,
      online,
      busy: Boolean(activeCallId),
    };
  }

  @Get('active')
  @ApiOperation({
    summary: 'Get current active or ringing call state for session recovery',
  })
  async getActiveCall(@CurrentUser() user: AuthenticatedUser) {
    const callId = await this.callStateService.getActiveCallIdForUser(
      user.userId,
    );
    if (!callId) {
      return null;
    }
    const state = await this.callStateService.getCallState(callId);
    if (!state) {
      return null;
    }
    return state;
  }
}
