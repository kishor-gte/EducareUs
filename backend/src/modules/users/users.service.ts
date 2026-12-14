import { HttpStatus, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findSanitizedAccountSummary(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        userProfile: true,
        studentProfile: {
          select: {
            id: true,
            completionStatus: true,
            completionPercentage: true,
            completedSections: true,
            pendingSections: true,
          },
        },
        adminProfile: {
          select: {
            id: true,
            displayName: true,
            designation: true,
            department: true,
          },
        },
        userPreference: true,
      },
    });

    if (!user) {
      throw new AppException('User account not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      id: user.id,
      email: user.email,
      mobileNumber: user.mobileNumber,
      role: user.role.code,
      accountStatus: user.accountStatus,
      mobileVerified: Boolean(user.mobileVerifiedAt),
      emailVerified: Boolean(user.emailVerifiedAt),
      mobileVerifiedAt: user.mobileVerifiedAt,
      emailVerifiedAt: user.emailVerifiedAt,
      mfaEnabled: user.mfaEnabled,
      lastLoginAt: user.lastLoginAt,
      passwordChangedAt: user.passwordChangedAt,
      createdAt: user.createdAt,
      profile: user.userProfile
        ? {
            fullName: user.userProfile.fullName,
            profileImageUrl: user.userProfile.profileImageUrl,
            preferredLanguage: user.userProfile.preferredLanguage,
          }
        : null,
      studentSummary: user.studentProfile,
      adminSummary: user.adminProfile,
      preferences: user.userPreference
        ? {
            emailNotifications: user.userPreference.emailNotifications,
            smsNotifications: user.userPreference.smsNotifications,
            securityAlerts: user.userPreference.securityAlerts,
            marketingOptIn: user.userPreference.marketingOptIn,
            preferredLanguage: user.userPreference.preferredLanguage,
            timezone: user.userPreference.timezone,
          }
        : null,
    };
  }

  async countActiveAdminsExcluding(excludeUserId: string): Promise<number> {
    return this.prisma.user.count({
      where: {
        id: { not: excludeUserId },
        accountStatus: 'ACTIVE',
        role: { code: 'ADMIN' },
      },
    });
  }
}
