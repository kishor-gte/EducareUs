import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DependencyStatusDto {
  @ApiProperty({ type: String, enum: ['up', 'down'], example: 'up' })
  status!: 'up' | 'down';

  @ApiPropertyOptional({ type: Number, example: 3 })
  latencyMs?: number;
}

export class HealthDependenciesDto {
  @ApiProperty({ type: () => DependencyStatusDto })
  database!: DependencyStatusDto;

  @ApiProperty({ type: () => DependencyStatusDto })
  redis!: DependencyStatusDto;
}

export class LivenessResponseDto {
  @ApiProperty({ type: String, example: 'ok' })
  status!: 'ok';

  @ApiProperty({ type: String, example: 'EducareUs' })
  service!: string;

  @ApiProperty({ type: String, example: '0.0.1' })
  version!: string;

  @ApiProperty({ type: Number, example: 42.15 })
  uptimeSeconds!: number;

  @ApiProperty({ type: String, example: '2026-12-11T06:30:00.000Z' })
  timestamp!: string;
}

export class ReadinessResponseDto {
  @ApiProperty({ type: String, enum: ['ok', 'degraded'], example: 'ok' })
  status!: 'ok' | 'degraded';

  @ApiProperty({ type: String, example: 'EducareUs' })
  service!: string;

  @ApiProperty({ type: String, example: '0.0.1' })
  version!: string;

  @ApiProperty({ type: Number, example: 42.15 })
  uptimeSeconds!: number;

  @ApiProperty({ type: String, example: '2026-12-11T06:30:00.000Z' })
  timestamp!: string;

  @ApiProperty({ type: () => HealthDependenciesDto })
  dependencies!: HealthDependenciesDto;
}

export class ApiErrorResponseDto {
  @ApiProperty({ type: Boolean, example: false })
  success!: false;

  @ApiProperty({ type: Number, example: 503 })
  statusCode!: number;

  @ApiProperty({ type: String, example: 'SERVICE_UNAVAILABLE' })
  code!: string;

  @ApiProperty({
    type: String,
    example: 'One or more critical dependencies are unavailable',
  })
  message!: string;

  @ApiProperty({ type: [Object], example: [] })
  errors!: unknown[];

  @ApiProperty({
    type: String,
    example: '8d9b8f30-1c4f-4e6d-9f6b-1a2b3c4d5e6f',
  })
  correlationId!: string;
}
