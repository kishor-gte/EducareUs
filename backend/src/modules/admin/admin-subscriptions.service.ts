import { HttpStatus, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import type {
  CreateSubscriptionPackageDto,
  UpdateSubscriptionPackageDto,
} from './dto/admin-subscriptions.dto';

@Injectable()
export class AdminSubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async listPackages() {
    return this.prisma.subscriptionPackage.findMany({
      orderBy: [
        { isPopular: 'desc' },
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    });
  }

  async createPackage(
    dto: CreateSubscriptionPackageDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.subscriptionPackage.create({
      data: {
        name: dto.name.trim(),
        durationMinutes: dto.durationMinutes,
        priceInRupees: dto.priceInRupees,
        descriptionPoints: dto.descriptionPoints,
        isPopular: dto.isPopular ?? false,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_SUBSCRIPTION_PACKAGE_CREATED',
      targetEntity: 'SubscriptionPackage',
      targetRecordId: created.id,
      correlationId,
      metadata: {
        name: created.name,
        durationMinutes: created.durationMinutes,
        priceInRupees: created.priceInRupees,
        isPopular: created.isPopular,
      },
    });

    return created;
  }

  async updatePackage(
    id: string,
    dto: UpdateSubscriptionPackageDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.subscriptionPackage.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppException('Subscription package not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.subscriptionPackage.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.durationMinutes !== undefined
          ? { durationMinutes: dto.durationMinutes }
          : {}),
        ...(dto.priceInRupees !== undefined
          ? { priceInRupees: dto.priceInRupees }
          : {}),
        ...(dto.descriptionPoints !== undefined
          ? { descriptionPoints: dto.descriptionPoints }
          : {}),
        ...(dto.isPopular !== undefined ? { isPopular: dto.isPopular } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_SUBSCRIPTION_PACKAGE_UPDATED',
      targetEntity: 'SubscriptionPackage',
      targetRecordId: id,
      correlationId,
      metadata: {
        name: updated.name,
        durationMinutes: updated.durationMinutes,
        priceInRupees: updated.priceInRupees,
        isPopular: updated.isPopular,
        isActive: updated.isActive,
      },
    });

    return updated;
  }

  async deletePackage(id: string, actorId: string, correlationId?: string) {
    const existing = await this.prisma.subscriptionPackage.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppException('Subscription package not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const [subscriptionCount, paymentOrderCount] = await Promise.all([
      this.prisma.studentSubscription.count({ where: { packageId: id } }),
      this.prisma.paymentOrder.count({ where: { packageId: id } }),
    ]);

    if (subscriptionCount > 0 || paymentOrderCount > 0) {
      throw new AppException(
        'This package has existing student subscriptions or payment records and cannot be deleted. Deactivate it instead to hide it from new purchases.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    await this.prisma.subscriptionPackage.delete({
      where: { id },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_SUBSCRIPTION_PACKAGE_DELETED',
      targetEntity: 'SubscriptionPackage',
      targetRecordId: id,
      correlationId,
      metadata: { name: existing.name },
    });

    return { id, deleted: true };
  }
}
