import { HttpStatus, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async listRoles() {
    const roles = await this.prisma.role.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
      include: {
        rolePermissions: {
          include: {
            permission: {
              select: {
                id: true,
                code: true,
                name: true,
                module: true,
              },
            },
          },
        },
      },
    });

    return roles.map((role) => ({
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      isSystemRole: role.isSystemRole,
      isActive: role.isActive,
      permissions: role.rolePermissions
        .map((rp) => rp.permission)
        .sort((a, b) => a.code.localeCompare(b.code)),
    }));
  }

  async findByCodeOrThrow(code: 'STUDENT' | 'ADMIN') {
    const role = await this.prisma.role.findUnique({
      where: { code },
    });
    if (!role || !role.isActive) {
      throw new AppException(`System role ${code} is not configured`, {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        code: ErrorCode.INTERNAL_SERVER_ERROR,
      });
    }
    return role;
  }

  assertSystemRoleProtected(roleCode: string): void {
    if (roleCode === 'ADMIN' || roleCode === 'STUDENT') {
      throw new AppException(
        `System role ${roleCode} cannot be deleted or modified`,
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ROLE_PROTECTED,
        },
      );
    }
  }
}
