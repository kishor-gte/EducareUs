import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';
import {
  ShortlistEntityType,
  ShortlistPriority,
} from '../../../generated/prisma/client';

export function sanitizePlainText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}

export class CreateShortlistItemDto {
  @ApiProperty({ enum: ShortlistEntityType })
  @IsEnum(ShortlistEntityType)
  entityType!: ShortlistEntityType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  entityId!: string;

  @ApiPropertyOptional({ enum: ShortlistPriority })
  @IsOptional()
  @IsEnum(ShortlistPriority)
  priority?: ShortlistPriority;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  collectionId?: string;
}

export class UpdateShortlistItemDto {
  @ApiPropertyOptional({ enum: ShortlistPriority, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsEnum(ShortlistPriority)
  priority?: ShortlistPriority | null;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsUUID()
  collectionId?: string | null;
}

export class ListShortlistQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: ShortlistEntityType })
  @IsOptional()
  @IsEnum(ShortlistEntityType)
  entityType?: ShortlistEntityType;

  @ApiPropertyOptional({ enum: ['HIGH', 'INTERESTED', 'EXPLORING', 'UNSET'] })
  @IsOptional()
  @IsString()
  priority?: 'HIGH' | 'INTERESTED' | 'EXPLORING' | 'UNSET';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  collectionId?: string;

  @ApiPropertyOptional({ enum: ['AVAILABLE', 'UNAVAILABLE'] })
  @IsOptional()
  @IsString()
  availability?: 'AVAILABLE' | 'UNAVAILABLE';

  @ApiPropertyOptional({
    enum: ['recent', 'oldest', 'name_asc', 'name_desc', 'priority'],
  })
  @IsOptional()
  @IsString()
  sort?: 'recent' | 'oldest' | 'name_asc' | 'name_desc' | 'priority';
}

export class CreateShortlistCollectionDto {
  @ApiProperty({ maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? sanitizePlainText(value) : value,
  )
  name!: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? sanitizePlainText(value) : value,
  )
  description?: string;
}

export class UpdateShortlistCollectionDto {
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? sanitizePlainText(value) : value,
  )
  name?: string;

  @ApiPropertyOptional({ maxLength: 255, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsString()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? sanitizePlainText(value) : value,
  )
  description?: string | null;
}
