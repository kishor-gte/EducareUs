import { HttpStatus, Injectable } from '@nestjs/common';
import {
  createPaginatedResult,
  ErrorCode,
  type PaginatedResult,
} from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CommunicationQuotaService } from '../../infrastructure/realtime/communication-quota.service';
import { MessagesGateway } from '../../infrastructure/realtime/messages.gateway';
import type { CounselorListUsersQueryDto } from './counselor.dto';

export interface CounselorUserListItem {
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileNumber: string | null;
  role: { code: string; name: string };
  accountStatus: string;
  mobileVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  state: { id: string; code: string; name: string } | null;
  currentEducationLevel: { id: string; code: string; name: string } | null;
  profileCompletionStatus: string | null;
  profileCompletionPercentage: number | null;
}

@Injectable()
export class CounselorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly messagesGateway: MessagesGateway,
    private readonly quotaService: CommunicationQuotaService,
  ) {}

  async listUsers(
    counselorUserId: string,
    query: CounselorListUsersQueryDto,
  ): Promise<PaginatedResult<CounselorUserListItem>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      counselorAssignment: {
        counselorUserId,
      },
    };

    if (query.accountStatus) {
      where.accountStatus = query.accountStatus;
    }

    if (query.roleCode) {
      where.role = { code: query.roleCode };
    }

    if (query.search) {
      const term = query.search.trim();
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { mobileNumber: { contains: term, mode: 'insensitive' } },
        {
          userProfile: {
            fullName: { contains: term, mode: 'insensitive' },
          },
        },
      ];
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          mobileNumber: true,
          accountStatus: true,
          mobileVerifiedAt: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
          role: { select: { code: true, name: true } },
          userProfile: {
            select: {
              fullName: true,
            },
          },
          studentProfile: {
            select: {
              completionStatus: true,
              completionPercentage: true,
              state: { select: { id: true, code: true, name: true } },
              currentEducationLevel: {
                select: { id: true, code: true, name: true },
              },
            },
          },
        },
      }),
    ]);

    const items: CounselorUserListItem[] = users.map((u) => ({
      userId: u.id,
      fullName: u.userProfile?.fullName ?? null,
      email: u.email,
      mobileNumber: u.mobileNumber,
      role: u.role,
      accountStatus: u.accountStatus,
      mobileVerified: Boolean(u.mobileVerifiedAt),
      emailVerified: Boolean(u.emailVerifiedAt),
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
      state: u.studentProfile?.state ?? null,
      currentEducationLevel: u.studentProfile?.currentEducationLevel ?? null,
      profileCompletionStatus: u.studentProfile?.completionStatus ?? null,
      profileCompletionPercentage:
        u.studentProfile?.completionPercentage ?? null,
    }));

    return createPaginatedResult(items, total, page, limit);
  }

  async getUserDetail(counselorUserId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        mobileNumber: true,
        accountStatus: true,
        mobileVerifiedAt: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        deletedAt: true,
        counselorAssignment: {
          select: { counselorUserId: true },
        },
        role: { select: { code: true, name: true } },
        userProfile: {
          select: {
            fullName: true,
            gender: true,
            dateOfBirth: true,
            preferredLanguage: true,
          },
        },
        studentProfile: {
          select: {
            completionStatus: true,
            completionPercentage: true,
            city: { select: { id: true, name: true } },
            district: { select: { id: true, name: true } },
            state: { select: { id: true, code: true, name: true } },
            currentEducationLevel: {
              select: { id: true, code: true, name: true },
            },
            educationHistories: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                customInstitutionName: true,
                customBoardName: true,
                customUniversityName: true,
                completionStatus: true,
                completionYear: true,
                percentage: true,
                cgpa: true,
                institution: { select: { canonicalName: true } },
                educationBoard: { select: { name: true } },
                university: { select: { name: true } },
                educationLevel: { select: { name: true } },
              },
            },
            examinationRecords: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                customExaminationName: true,
                academicYear: true,
                qualificationStatus: true,
                score: true,
                rank: true,
                percentile: true,
                examination: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (
      !user ||
      user.deletedAt ||
      user.counselorAssignment?.counselorUserId !== counselorUserId
    ) {
      throw new AppException('User not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      userId: user.id,
      email: user.email,
      mobileNumber: user.mobileNumber,
      role: user.role,
      accountStatus: user.accountStatus,
      mobileVerified: Boolean(user.mobileVerifiedAt),
      emailVerified: Boolean(user.emailVerifiedAt),
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      profile: user.userProfile
        ? {
            ...user.userProfile,
            cityName: user.studentProfile?.city?.name ?? null,
            district: user.studentProfile?.district ?? null,
            state: user.studentProfile?.state ?? null,
          }
        : null,
      studentProfile: user.studentProfile
        ? {
            profileCompletionStatus: user.studentProfile.completionStatus,
            profileCompletionPercentage:
              user.studentProfile.completionPercentage,
            currentEducationLevel: user.studentProfile.currentEducationLevel,
            educationHistories: user.studentProfile.educationHistories.map(
              (edu) => ({
                id: edu.id,
                institutionName:
                  edu.institution?.canonicalName ??
                  edu.customInstitutionName ??
                  null,
                boardOrUniversityName:
                  edu.educationBoard?.name ??
                  edu.university?.name ??
                  edu.customBoardName ??
                  edu.customUniversityName ??
                  null,
                academicStatus: edu.completionStatus,
                passingYear: edu.completionYear,
                percentage: edu.percentage,
                cgpa: edu.cgpa,
                educationLevel: edu.educationLevel,
              }),
            ),
            examinationRecords: user.studentProfile.examinationRecords.map(
              (ex) => ({
                id: ex.id,
                examName:
                  ex.examination?.name ?? ex.customExaminationName ?? null,
                examYear: ex.academicYear,
                qualificationStatus: ex.qualificationStatus,
                scoreValue: ex.score,
                rankValue: ex.rank,
                percentile: ex.percentile,
              }),
            ),
          }
        : null,
    };
  }

  async listMessageThreads(counselorUserId: string) {
    const assignments = await this.prisma.counselorAssignment.findMany({
      where: {
        counselorUserId,
        student: { deletedAt: null },
      },
      orderBy: { assignedAt: 'desc' },
      select: {
        id: true,
        assignedAt: true,
        student: {
          select: {
            id: true,
            email: true,
            mobileNumber: true,
            userProfile: { select: { fullName: true, profileImageUrl: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            body: true,
            createdAt: true,
          },
        },
      },
    });

    const onlineStatuses: boolean[] = await Promise.all(
      assignments.map((a) =>
        this.messagesGateway.isParticipantOnline(a.student.id),
      ),
    );

    return assignments.map((a, idx) => ({
      studentUserId: a.student.id,
      fullName: a.student.userProfile?.fullName ?? 'Student',
      profileImageUrl: a.student.userProfile?.profileImageUrl ?? null,
      email: a.student.email,
      mobileNumber: a.student.mobileNumber,
      isOnline: onlineStatuses[idx] ?? false,
      assignedAt: a.assignedAt,
      lastMessage: a.messages[0]?.body ?? null,
      lastMessageAt: a.messages[0]?.createdAt ?? null,
    }));
  }

  async getStudentMessages(counselorUserId: string, studentUserId: string) {
    const assignment = await this.prisma.counselorAssignment.findFirst({
      where: {
        counselorUserId,
        studentUserId,
        student: { deletedAt: null },
      },
      select: {
        id: true,
        student: {
          select: {
            id: true,
            email: true,
            mobileNumber: true,
            userProfile: { select: { fullName: true, profileImageUrl: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            senderUserId: true,
            body: true,
            createdAt: true,
          },
        },
        callSessions: {
          orderBy: { initiatedAt: 'asc' },
          select: {
            id: true,
            callerUserId: true,
            receiverUserId: true,
            callType: true,
            status: true,
            initiatedAt: true,
            connectedAt: true,
            endedAt: true,
            durationSeconds: true,
            terminationReason: true,
          },
        },
      },
    });

    if (!assignment) {
      throw new AppException('Assigned student not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const [isOnline, quota] = await Promise.all([
      this.messagesGateway.isParticipantOnline(assignment.student.id),
      this.quotaService.getQuotaByAssignmentId(assignment.id),
    ]);

    return {
      quota,
      student: {
        studentUserId: assignment.student.id,
        fullName: assignment.student.userProfile?.fullName ?? 'Student',
        profileImageUrl:
          assignment.student.userProfile?.profileImageUrl ?? null,
        email: assignment.student.email,
        mobileNumber: assignment.student.mobileNumber,
        isOnline,
      },
      messages: assignment.messages.map((m) => ({
        id: m.id,
        senderUserId: m.senderUserId,
        isMine: m.senderUserId === counselorUserId,
        body: m.body,
        createdAt: m.createdAt,
      })),
      callSessions: assignment.callSessions.map((c) => ({
        id: c.id,
        callerUserId: c.callerUserId,
        receiverUserId: c.receiverUserId,
        isOutgoing: c.callerUserId === counselorUserId,
        callType: c.callType,
        status: c.status,
        initiatedAt: c.initiatedAt,
        connectedAt: c.connectedAt,
        endedAt: c.endedAt,
        durationSeconds: c.durationSeconds,
        terminationReason: c.terminationReason,
      })),
    };
  }

  async sendStudentMessage(
    counselorUserId: string,
    studentUserId: string,
    bodyText: string,
  ) {
    const body = bodyText.trim();
    if (!body) {
      throw new AppException('Message cannot be empty', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const assignment = await this.prisma.counselorAssignment.findFirst({
      where: {
        counselorUserId,
        studentUserId,
        student: { deletedAt: null },
      },
      select: { id: true },
    });

    if (!assignment) {
      throw new AppException('Assigned student not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const quota = await this.quotaService.getQuotaByAssignmentId(assignment.id);
    if (quota && quota.remainingSeconds <= 0) {
      throw new AppException(
        'Student free communication quota is exhausted. Waiting for student subscription.',
        {
          statusCode: HttpStatus.PAYMENT_REQUIRED,
          code: ErrorCode.QUOTA_EXCEEDED,
        },
      );
    }

    const created = await this.prisma.counselorMessage.create({
      data: {
        assignmentId: assignment.id,
        senderUserId: counselorUserId,
        body,
      },
      select: {
        id: true,
        senderUserId: true,
        body: true,
        createdAt: true,
      },
    });

    this.messagesGateway.emitNewMessage(studentUserId, {
      id: created.id,
      senderUserId: created.senderUserId,
      body: created.body,
      createdAt: created.createdAt,
      studentUserId,
    });

    return {
      id: created.id,
      senderUserId: created.senderUserId,
      isMine: true,
      body: created.body,
      createdAt: created.createdAt,
    };
  }
}
