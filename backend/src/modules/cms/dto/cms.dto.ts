import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  CmsEnquiryStatus,
  CmsPageCategory,
} from '../../../generated/prisma/client';

export class SaveCmsPageDraftDto {
  @IsString()
  @MinLength(2)
  @MaxLength(256)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  heading?: string;

  @IsOptional()
  @IsString()
  contentHtml?: string;

  @IsOptional()
  @IsObject()
  structuredData?: Record<string, unknown>;

  @IsOptional()
  @IsDateString()
  effectiveDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  seoTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  seoDescription?: string;
}

export class DeleteCmsTargetDto {
  @IsOptional()
  @IsEnum(['DRAFT', 'PUBLISHED', 'ALL'])
  target?: 'DRAFT' | 'PUBLISHED' | 'ALL';
}

export class CreateBlogCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(128)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  description?: string;
}

export class SaveBlogPostDraftDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(256)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  shortDescription?: string;

  @IsString()
  @MinLength(10)
  contentHtml!: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  featuredImageUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  featuredImageUrls?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(160)
  authorName?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(256)
  seoTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  seoDescription?: string;
}

export class SaveFaqDraftDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(512)
  question!: string;

  @IsString()
  @MinLength(5)
  answerHtml!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(128)
  category!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class ReorderFaqsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  orderedIds!: string[];
}

export class SubmitContactEnquiryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  fullName!: string;

  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(24)
  mobileNumber!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(256)
  subject!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  message!: string;

  // Optional honeypot field for spam bots
  @IsOptional()
  @IsString()
  @MaxLength(128)
  website?: string;
}

export class UpdateEnquiryStatusDto {
  @IsEnum(CmsEnquiryStatus)
  status!: CmsEnquiryStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNotes?: string;
}

export { CmsPageCategory };
