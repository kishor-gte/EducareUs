import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequireRoles,
} from '../../common';
import { CommunicationQuotaService } from './communication-quota.service';
import { MessagesGateway } from './messages.gateway';
import { PresenceService } from './presence.service';

class ChatTickDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  seconds?: number;
}

class CreateRazorpayOrderDto {
  @IsUUID()
  packageId!: string;
}

class VerifyRazorpayPaymentDto {
  @IsOptional()
  @IsUUID()
  packageId?: string;

  @IsString()
  razorpayOrderId!: string;

  @IsString()
  razorpayPaymentId!: string;

  @IsString()
  razorpaySignature!: string;
}

class UpdateRazorpayOrderStatusDto {
  @IsString()
  razorpayOrderId!: string;

  @IsIn(['FAILED', 'CANCELLED'])
  status!: 'FAILED' | 'CANCELLED';

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}

@ApiTags('Subscriptions & Communication Quota')
@ApiBearerAuth('JWT-auth')
@Controller({ path: 'subscriptions', version: '1' })
export class SubscriptionsController {
  constructor(
    private readonly quotaService: CommunicationQuotaService,
    private readonly messagesGateway: MessagesGateway,
    private readonly presenceService: PresenceService,
  ) {}

  @Get('packages')
  @RequireRoles('STUDENT', 'COUNSELOR')
  @ApiOperation({ summary: 'List active communication subscription packages' })
  async listPackages() {
    return this.quotaService.listActivePackages();
  }

  @Get('my-quota')
  @RequireRoles('STUDENT')
  @ApiOperation({ summary: 'Get cumulative free & paid communication quota' })
  async getMyQuota(@CurrentUser() user: AuthenticatedUser) {
    const [quota, subscriptions] = await Promise.all([
      this.quotaService.getQuotaForStudent(user.userId),
      this.quotaService.listStudentSubscriptions(user.userId),
    ]);
    return { quota, subscriptions };
  }

  @Get('student-quota/:studentUserId')
  @RequireRoles('COUNSELOR')
  @ApiOperation({
    summary: 'Get cumulative communication quota for an assigned student',
  })
  async getStudentQuota(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentUserId', ParseUUIDPipe) studentUserId: string,
  ) {
    const quota = await this.quotaService.getQuotaForStudent(studentUserId);
    if (!quota || quota.counselorUserId !== user.userId) {
      throw new ForbiddenException(
        'You are not authorized to view quota for this student.',
      );
    }
    return { quota };
  }

  @Post('quota/chat-tick')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('STUDENT')
  @ApiOperation({
    summary: 'Record active chat communication time against cumulative quota',
  })
  async recordChatTick(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChatTickDto,
  ) {
    const existing = await this.quotaService.getQuotaForStudent(user.userId);
    if (!existing) {
      return { quota: null, active: false };
    }
    const bothInMessages = await this.presenceService.areBothInMessagesPage(
      existing.studentUserId,
      existing.counselorUserId,
    );
    if (!bothInMessages) {
      return { quota: existing, active: false };
    }
    const updated = await this.quotaService.consumeSeconds(
      existing.assignmentId,
      dto.seconds ?? 5,
      { isChatTick: true },
    );
    if (updated) {
      this.messagesGateway.emitQuotaUpdated(updated);
    }
    return { quota: updated, active: true };
  }

  @Post('razorpay/order')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('STUDENT')
  @ApiOperation({
    summary: 'Create a Razorpay payment order for a subscription package',
  })
  async createRazorpayOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateRazorpayOrderDto,
  ) {
    return this.quotaService.createRazorpayOrder(user.userId, dto.packageId);
  }

  @Post('razorpay/verify')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('STUDENT')
  @ApiOperation({
    summary: 'Verify Razorpay payment signature and activate subscription',
  })
  async verifyRazorpayPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: VerifyRazorpayPaymentDto,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.quotaService.verifyRazorpayPaymentAndActivate({
      studentUserId: user.userId,
      packageId: dto.packageId,
      razorpayOrderId: dto.razorpayOrderId,
      razorpayPaymentId: dto.razorpayPaymentId,
      razorpaySignature: dto.razorpaySignature,
      correlationId,
    });
    this.messagesGateway.emitQuotaUpdated(result.quota);
    return result;
  }

  @Post('razorpay/status')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('STUDENT')
  @ApiOperation({
    summary: 'Record a failed or cancelled Razorpay payment order',
  })
  async updateRazorpayOrderStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateRazorpayOrderStatusDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.quotaService.markPaymentOrderStatus({
      studentUserId: user.userId,
      razorpayOrderId: dto.razorpayOrderId,
      status: dto.status,
      reason: dto.reason,
      correlationId,
    });
  }

  @Post('subscribe')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('STUDENT')
  @ApiOperation({
    summary:
      'Activate a free subscription package (paid packages require verified Razorpay payment)',
  })
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateRazorpayOrderDto,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.quotaService.subscribeStudentToPackage(
      user.userId,
      dto.packageId,
      correlationId,
    );
    this.messagesGateway.emitQuotaUpdated(result.quota);
    return result;
  }
}
