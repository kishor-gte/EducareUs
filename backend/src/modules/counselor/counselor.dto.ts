import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AccountStatus } from '../../generated/prisma/client';

export class CounselorListUsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search by full name, email, or mobile number',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : undefined,
  )
  search?: string;

  @ApiPropertyOptional({ enum: AccountStatus })
  @IsOptional()
  @IsEnum(AccountStatus)
  accountStatus?: AccountStatus;

  @ApiPropertyOptional({
    description: 'Filter by role code (e.g. STUDENT, COUNSELOR, ADMIN)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : undefined,
  )
  roleCode?: string;
}

export class SendCounselorMessageDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : '',
  )
  body?: string;

  @IsOptional()
  @IsUUID()
  replyToMessageId?: string;
}
