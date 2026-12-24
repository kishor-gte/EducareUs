import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../../common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import type {
  CreateScholarshipCategoryDto,
  CreateScholarshipSubjectDto,
  CreateScholarshipTopicDto,
} from '../dto/scholarship-exams.dto';
import {
  DEFAULT_SCHOLARSHIP_CATEGORIES,
  slugifyText,
} from '../scholarship-exams.constants';

@Injectable()
export class ScholarshipTaxonomyService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaultCategories(): Promise<void> {
    const count = await this.prisma.scholarshipExamCategory.count();
    if (count > 0) return;

    for (let i = 0; i < DEFAULT_SCHOLARSHIP_CATEGORIES.length; i += 1) {
      const cat = DEFAULT_SCHOLARSHIP_CATEGORIES[i];
      const slug = slugifyText(cat.name);
      await this.prisma.scholarshipExamCategory.upsert({
        where: { slug },
        update: {},
        create: {
          name: cat.name,
          slug,
          description: cat.description,
          sortOrder: i + 1,
          isActive: true,
        },
      });
    }
  }

  async listTaxonomy() {
    await this.ensureDefaultCategories();
    return this.prisma.scholarshipExamCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        subjects: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
          include: {
            topics: {
              where: { isActive: true },
              orderBy: { name: 'asc' },
            },
          },
        },
      },
    });
  }

  async createCategory(dto: CreateScholarshipCategoryDto, actorUserId: string) {
    const name = dto.name.trim();
    const slug = slugifyText(name);
    const existing = await this.prisma.scholarshipExamCategory.findFirst({
      where: {
        OR: [{ slug }, { name: { equals: name, mode: 'insensitive' } }],
      },
    });
    if (existing) {
      throw new AppException(`Category "${name}" already exists.`, {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }
    return this.prisma.scholarshipExamCategory.create({
      data: {
        name,
        slug,
        description: dto.description?.trim() || null,
        sortOrder: dto.sortOrder ?? 100,
        createdByUserId: actorUserId,
      },
    });
  }

  async createSubject(dto: CreateScholarshipSubjectDto) {
    const cat = await this.prisma.scholarshipExamCategory.findUnique({
      where: { id: dto.categoryId },
    });
    if (!cat) {
      throw new AppException('Category not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    const name = dto.name.trim();
    const slug = slugifyText(name);
    const existing = await this.prisma.scholarshipExamSubject.findUnique({
      where: { categoryId_slug: { categoryId: dto.categoryId, slug } },
    });
    if (existing) {
      throw new AppException(
        `Subject "${name}" already exists in this category.`,
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }
    return this.prisma.scholarshipExamSubject.create({
      data: {
        categoryId: dto.categoryId,
        name,
        slug,
      },
    });
  }

  async createTopic(dto: CreateScholarshipTopicDto) {
    const subject = await this.prisma.scholarshipExamSubject.findUnique({
      where: { id: dto.subjectId },
    });
    if (!subject) {
      throw new AppException('Subject not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    const name = dto.name.trim();
    const slug = slugifyText(name);
    const existing = await this.prisma.scholarshipExamTopic.findUnique({
      where: { subjectId_slug: { subjectId: dto.subjectId, slug } },
    });
    if (existing) {
      throw new AppException(
        `Topic "${name}" already exists in this subject.`,
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }
    return this.prisma.scholarshipExamTopic.create({
      data: {
        subjectId: dto.subjectId,
        name,
        slug,
      },
    });
  }
}
