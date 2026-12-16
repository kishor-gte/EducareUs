import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';

const PERMISSION_CACHE_NAMESPACE = 'auth:permissions:role';
const PERMISSION_CACHE_TTL_SECONDS = 300;
const COUNSELOR_BASELINE_PERMISSIONS = [
  'profile.read_own',
  'profile.update_own',
  'sessions.read_own',
  'sessions.revoke_own',
] as const;

@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  async getEffectivePermissionsForRole(roleCode: string): Promise<string[]> {
    try {
      const cached = await this.redisService.get(
        PERMISSION_CACHE_NAMESPACE,
        roleCode,
      );
      if (cached) {
        const parsed = JSON.parse(cached) as string[];
        if (roleCode !== 'COUNSELOR' || parsed.includes('profile.read_own')) {
          return parsed;
        }
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Redis cache miss';
      this.logger.warn(`Permission cache read skipped for ${roleCode}: ${msg}`);
    }

    const role = await this.prisma.role.findUnique({
      where: { code: roleCode },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role || !role.isActive) {
      return [];
    }

    let codes = role.rolePermissions
      .filter((rp) => rp.permission.isActive)
      .map((rp) => rp.permission.code)
      .sort();

    if (roleCode === 'COUNSELOR' && !codes.includes('profile.read_own')) {
      const baselinePerms = await this.prisma.permission.findMany({
        where: {
          code: { in: [...COUNSELOR_BASELINE_PERMISSIONS] },
          isActive: true,
        },
        select: { id: true, code: true },
      });
      for (const perm of baselinePerms) {
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: { roleId: role.id, permissionId: perm.id },
          },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
      codes = Array.from(
        new Set([...codes, ...baselinePerms.map((p) => p.code)]),
      ).sort();
    }

    try {
      await this.redisService.set(
        PERMISSION_CACHE_NAMESPACE,
        roleCode,
        JSON.stringify(codes),
        PERMISSION_CACHE_TTL_SECONDS,
      );
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Redis cache error';
      this.logger.warn(
        `Permission cache write skipped for ${roleCode}: ${msg}`,
      );
    }

    return codes;
  }

  async invalidateRoleCache(roleCode: string): Promise<void> {
    try {
      await this.redisService.del(PERMISSION_CACHE_NAMESPACE, roleCode);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Redis error';
      this.logger.warn(
        `Permission cache invalidation failed for ${roleCode}: ${msg}`,
      );
    }
  }

  async listAllPermissions() {
    return this.prisma.permission.findMany({
      where: { isActive: true },
      orderBy: [{ module: 'asc' }, { code: 'asc' }],
      select: {
        id: true,
        code: true,
        name: true,
        module: true,
        description: true,
        isActive: true,
      },
    });
  }
}
