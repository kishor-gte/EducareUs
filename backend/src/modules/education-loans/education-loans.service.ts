import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure';
import type { Prisma } from '../../generated/prisma/client';
import {
  CreateEducationLoanDto,
  UpdateEducationLoanDto,
} from './dto/education-loan.dto';

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150);
}

@Injectable()
export class EducationLoansService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic() {
    return this.prisma.educationLoanInfo.findMany({
      where: { isPublished: true },
      orderBy: [{ displayOrder: 'asc' }, { loanType: 'asc' }],
    });
  }

  async getPublicBySlug(slug: string) {
    const item = await this.prisma.educationLoanInfo.findFirst({
      where: { slug, isPublished: true },
    });
    if (!item) {
      throw new NotFoundException('Education loan info not found');
    }
    return item;
  }

  async listAdmin() {
    return this.prisma.educationLoanInfo.findMany({
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createAdmin(dto: CreateEducationLoanDto) {
    const loanType = dto.loanType.trim();
    const slug = toSlug(loanType) || `loan-${Date.now()}`;

    const existing = await this.prisma.educationLoanInfo.findFirst({
      where: { OR: [{ loanType }, { slug }] },
    });
    if (existing) {
      throw new ConflictException(
        `Education loan type "${loanType}" already exists.`,
      );
    }

    return this.prisma.educationLoanInfo.create({
      data: {
        loanType,
        slug,
        subtitle: dto.subtitle?.trim() || null,
        overview: dto.overview?.trim() || null,
        typesInfo: dto.typesInfo?.trim() || null,
        eligibilityCriteria: dto.eligibilityCriteria?.trim() || null,
        expensesCovered: dto.expensesCovered?.trim() || null,
        requiredDocuments: dto.requiredDocuments?.trim() || null,
        applicationProcess: dto.applicationProcess?.trim() || null,
        interestAndRepayment: dto.interestAndRepayment?.trim() || null,
        collateralAndCoApplicant: dto.collateralAndCoApplicant?.trim() || null,
        governmentSchemes: dto.governmentSchemes?.trim() || null,
        faqs: (dto.faqs ?? []) as unknown as Prisma.InputJsonValue,
        displayOrder: dto.displayOrder ?? 0,
        isPublished: dto.isPublished ?? true,
      },
    });
  }

  async updateAdmin(id: string, dto: UpdateEducationLoanDto) {
    const existing = await this.prisma.educationLoanInfo.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Education loan info not found');
    }

    let nextLoanType = existing.loanType;
    let nextSlug = existing.slug;
    if (dto.loanType !== undefined) {
      nextLoanType = dto.loanType.trim();
      nextSlug = toSlug(nextLoanType) || existing.slug;
      const duplicate = await this.prisma.educationLoanInfo.findFirst({
        where: {
          id: { not: id },
          OR: [{ loanType: nextLoanType }, { slug: nextSlug }],
        },
      });
      if (duplicate) {
        throw new ConflictException(
          `Education loan type "${nextLoanType}" already exists.`,
        );
      }
    }

    return this.prisma.educationLoanInfo.update({
      where: { id },
      data: {
        loanType: nextLoanType,
        slug: nextSlug,
        subtitle:
          dto.subtitle !== undefined ? dto.subtitle.trim() || null : undefined,
        overview:
          dto.overview !== undefined ? dto.overview.trim() || null : undefined,
        typesInfo:
          dto.typesInfo !== undefined
            ? dto.typesInfo.trim() || null
            : undefined,
        eligibilityCriteria:
          dto.eligibilityCriteria !== undefined
            ? dto.eligibilityCriteria.trim() || null
            : undefined,
        expensesCovered:
          dto.expensesCovered !== undefined
            ? dto.expensesCovered.trim() || null
            : undefined,
        requiredDocuments:
          dto.requiredDocuments !== undefined
            ? dto.requiredDocuments.trim() || null
            : undefined,
        applicationProcess:
          dto.applicationProcess !== undefined
            ? dto.applicationProcess.trim() || null
            : undefined,
        interestAndRepayment:
          dto.interestAndRepayment !== undefined
            ? dto.interestAndRepayment.trim() || null
            : undefined,
        collateralAndCoApplicant:
          dto.collateralAndCoApplicant !== undefined
            ? dto.collateralAndCoApplicant.trim() || null
            : undefined,
        governmentSchemes:
          dto.governmentSchemes !== undefined
            ? dto.governmentSchemes.trim() || null
            : undefined,
        faqs:
          dto.faqs !== undefined
            ? (dto.faqs as unknown as Prisma.InputJsonValue)
            : undefined,
        displayOrder: dto.displayOrder,
        isPublished: dto.isPublished,
      },
    });
  }

  async deleteAdmin(id: string) {
    const existing = await this.prisma.educationLoanInfo.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Education loan info not found');
    }
    await this.prisma.educationLoanInfo.delete({ where: { id } });
    return { id };
  }
}
