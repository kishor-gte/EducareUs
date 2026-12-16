import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateSubscriptionPackageDto {
  @ApiProperty({ example: 'Career Pro Mentorship', maxLength: 160 })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name!: string;

  @ApiProperty({ example: 45, description: 'Session duration in minutes' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  durationMinutes!: number;

  @ApiProperty({ example: 499, description: 'Package price in Indian Rupees' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000000)
  priceInRupees!: number;

  @ApiProperty({
    type: [String],
    example: ['1-on-1 counselor session', 'College shortlist review'],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(300, { each: true })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? value
          .map((v) => (typeof v === 'string' ? v.trim() : ''))
          .filter((v) => v.length > 0)
      : value,
  )
  descriptionPoints!: string[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPopular?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  sortOrder?: number;
}

export class UpdateSubscriptionPackageDto extends PartialType(
  CreateSubscriptionPackageDto,
) {}
