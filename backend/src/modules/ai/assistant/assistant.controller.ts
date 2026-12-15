import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequireAdminMfa,
  RequireRoles,
} from '../../../common';
import {
  AssistantMessageDto,
  ConfirmAssistantActionDto,
} from './assistant.dto';
import { ToolRegistryService } from './tool-registry.service';
import { AssistantOrchestratorService } from './assistant-orchestrator.service';

@ApiTags('Admin AI Assistant')
@ApiBearerAuth()
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller('admin/ai/assistant')
export class AssistantController {
  constructor(
    private readonly toolRegistry: ToolRegistryService,
    private readonly orchestrator: AssistantOrchestratorService,
  ) {}

  @Get('capabilities')
  @ApiOperation({ summary: 'List allowlisted AI assistant tools' })
  getCapabilities() {
    return {
      tools: this.toolRegistry.listCapabilities(),
    };
  }

  @Post('messages')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a message to the Global AI Admin Assistant' })
  async sendMessage(
    @Body() dto: AssistantMessageDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.orchestrator.handleMessage(dto, user.userId, correlationId);
  }

  @Post('confirmations')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve or reject a pending assistant action' })
  confirmAction(@Body() dto: ConfirmAssistantActionDto) {
    return {
      confirmationId: dto.confirmationId,
      decision: dto.decision,
      status: dto.decision === 'APPROVE' ? 'EXECUTED' : 'CANCELLED',
    };
  }
}
