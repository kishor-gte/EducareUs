import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class EducationLoanFaqItemDto {
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  question!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(4000)
  answer!: string;
}

export class CreateEducationLoanDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  loanType!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string;

  @IsOptional()
  @IsString()
  overview?: string;

  @IsOptional()
  @IsString()
  typesInfo?: string;

  @IsOptional()
  @IsString()
  eligibilityCriteria?: string;

  @IsOptional()
  @IsString()
  expensesCovered?: string;

  @IsOptional()
  @IsString()
  requiredDocuments?: string;

  @IsOptional()
  @IsString()
  applicationProcess?: string;

  @IsOptional()
  @IsString()
  interestAndRepayment?: string;

  @IsOptional()
  @IsString()
  collateralAndCoApplicant?: string;

  @IsOptional()
  @IsString()
  governmentSchemes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EducationLoanFaqItemDto)
  faqs?: EducationLoanFaqItemDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class UpdateEducationLoanDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  loanType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string;

  @IsOptional()
  @IsString()
  overview?: string;

  @IsOptional()
  @IsString()
  typesInfo?: string;

  @IsOptional()
  @IsString()
  eligibilityCriteria?: string;

  @IsOptional()
  @IsString()
  expensesCovered?: string;

  @IsOptional()
  @IsString()
  requiredDocuments?: string;

  @IsOptional()
  @IsString()
  applicationProcess?: string;

  @IsOptional()
  @IsString()
  interestAndRepayment?: string;

  @IsOptional()
  @IsString()
  collateralAndCoApplicant?: string;

  @IsOptional()
  @IsString()
  governmentSchemes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EducationLoanFaqItemDto)
  faqs?: EducationLoanFaqItemDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
