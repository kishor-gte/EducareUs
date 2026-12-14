import { Controller, Get } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';
import {
  ApiErrorResponseDto,
  LivenessResponseDto,
  ReadinessResponseDto,
} from './dto/health-response.dto';
import { HealthService } from './health.service';

@ApiTags('Health')
@ApiExtraModels(LivenessResponseDto, ReadinessResponseDto, ApiErrorResponseDto)
@Public()
@SkipThrottle()
@Controller({
  path: 'health',
  version: '1',
})
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: 'Get overall service and dependency health status',
  })
  @ApiOkResponse({
    description: 'Service health overview including dependency statuses',
    type: ReadinessResponseDto,
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected internal server error',
    type: ApiErrorResponseDto,
  })
  async getHealth(): Promise<ReadinessResponseDto> {
    return this.healthService.getOverview();
  }

  @Get('live')
  @ApiOperation({
    summary: 'Liveness probe confirming process responsiveness',
  })
  @ApiOkResponse({
    description: 'Application process is alive',
    type: LivenessResponseDto,
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected internal server error',
    type: ApiErrorResponseDto,
  })
  getLive(): LivenessResponseDto {
    return this.healthService.getLiveness();
  }

  @Get('ready')
  @ApiOperation({
    summary: 'Readiness probe verifying PostgreSQL and Redis connectivity',
  })
  @ApiOkResponse({
    description: 'Application and all critical dependencies are ready',
    type: ReadinessResponseDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'One or more critical dependencies are unavailable',
    type: ApiErrorResponseDto,
  })
  async getReady(): Promise<ReadinessResponseDto> {
    return this.healthService.getReadiness();
  }
}
