import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ConsentType } from '../../../generated/prisma/client';

export class UpdateConsentDto {
  @ApiProperty({
    enum: ConsentType,
    example: ConsentType.MARKETING_COMMUNICATION,
  })
  @IsEnum(ConsentType)
  consentType!: ConsentType;

  @ApiProperty({ example: false })
  @IsBoolean()
  isGranted!: boolean;
}

export class RequestAccountDeletionDto {
  @ApiPropertyOptional({
    description: 'Optional reason for account deletion request',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;

  @ApiPropertyOptional({
    description:
      'Current password for identity verification when password auth is enabled',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;
}
