import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../common';
import { AuditOutcome } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  CreateCareerCategoryDto,
  CreateCareerRoleDto,
  UpdateCareerCategoryDto,
  UpdateCareerRoleDto,
} from './dto/admin-careers.dto';

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

@Injectable()
export class AdminCareersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async listCategories() {
    return this.prisma.careerCategory.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { careerRoles: true } },
      },
    });
  }

  async createCategory(
    dto: CreateCareerCategoryDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const created = await this.prisma.careerCategory.create({
      data: {
        code,
        name: dto.name.trim(),
        slug: `${toSlug(dto.name)}-${Date.now().toString(36)}`,
        parentId: dto.parentId ?? null,
        description: dto.description?.trim() || null,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.career_category.created',
      targetEntity: 'CareerCategory',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateCategory(
    id: string,
    dto: UpdateCareerCategoryDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.careerCategory.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Career category not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.careerCategory.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.career_category.updated',
      targetEntity: 'CareerCategory',
      targetRecordId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async listRoles(categoryId?: string) {
    return this.prisma.careerRole.findMany({
      where: categoryId ? { categoryId } : undefined,
      orderBy: { title: 'asc' },
      include: {
        category: { select: { id: true, code: true, name: true } },
      },
    });
  }

  async createRole(
    dto: CreateCareerRoleDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const created = await this.prisma.careerRole.create({
      data: {
        categoryId: dto.categoryId,
        code,
        title: dto.title.trim(),
        slug: `${toSlug(dto.title)}-${Date.now().toString(36)}`,
        summary: dto.summary?.trim() || null,
        isActive: dto.isActive ?? true,
      },
      include: {
        category: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.career_role.created',
      targetEntity: 'CareerRole',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, title: created.title },
    });

    return created;
  }

  async updateRole(
    id: string,
    dto: UpdateCareerRoleDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.careerRole.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('Career role not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.careerRole.update({
      where: { id },
      data: {
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.summary !== undefined
          ? { summary: dto.summary.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: {
        category: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.career_role.updated',
      targetEntity: 'CareerRole',
      targetRecordId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }
}
