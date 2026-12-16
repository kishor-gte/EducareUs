import { HttpStatus, Injectable } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  createPaginatedResult,
  ErrorCode,
  type PaginatedResult,
} from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CommunicationQuotaService } from '../../infrastructure/realtime/communication-quota.service';
import {
  CounselorMessagingService,
  MESSAGE_RECORD_SELECT,
} from '../../infrastructure/realtime/counselor-messaging.service';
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
    private readonly counselorMessaging: CounselorMessagingService,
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

  private hasStudentPhotoOnDisk(studentUserId: string): boolean {
    const dir = join(process.cwd(), 'uploads', 'students', studentUserId);
    return ['jpg', 'png', 'webp'].some((ext) =>
      existsSync(join(dir, `avatar.${ext}`)),
    );
  }

  private resolveStudentPhotoForCounselor(
    studentUserId: string,
    rawUrl: string | null | undefined,
  ): string | null {
    if (!rawUrl) {
      return this.hasStudentPhotoOnDisk(studentUserId)
        ? `/api/v1/counselor/users/${studentUserId}/photo`
        : null;
    }
    if (rawUrl.includes('/students/me/profile-photo')) {
      const qIdx = rawUrl.indexOf('?');
      const query = qIdx >= 0 ? rawUrl.slice(qIdx) : '';
      return `/api/v1/counselor/users/${studentUserId}/photo${query}`;
    }
    return rawUrl;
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
          where: { deletedForCounselor: false },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            body: true,
            attachmentName: true,
            deletedForEveryoneAt: true,
            createdAt: true,
          },
        },
      },
    });

    const assignmentIds = assignments.map((a) => a.id);
    const [onlineStatuses, unreadRows] = await Promise.all([
      Promise.all(
        assignments.map((a) =>
          this.messagesGateway.isParticipantOnline(a.student.id),
        ),
      ),
      assignmentIds.length > 0
        ? this.prisma.counselorMessage.groupBy({
            by: ['assignmentId'],
            where: {
              assignmentId: { in: assignmentIds },
              senderUserId: { not: counselorUserId },
              readAt: null,
              deletedForCounselor: false,
              deletedForEveryoneAt: null,
            },
            _count: { _all: true },
          })
        : Promise.resolve([]),
    ]);

    const unreadByAssignment = new Map<string, number>();
    for (const row of unreadRows) {
      unreadByAssignment.set(row.assignmentId, row._count._all);
    }

    const threads = assignments.map((a, idx) => {
      const latest = a.messages[0];
      const lastMessage = latest
        ? latest.deletedForEveryoneAt
          ? 'This message was deleted'
          : latest.body ||
            (latest.attachmentName
              ? `Attachment: ${latest.attachmentName}`
              : null)
        : null;

      return {
        studentUserId: a.student.id,
        fullName: a.student.userProfile?.fullName ?? 'Student',
        profileImageUrl: this.resolveStudentPhotoForCounselor(
          a.student.id,
          a.student.userProfile?.profileImageUrl,
        ),
        email: a.student.email,
        mobileNumber: a.student.mobileNumber,
        isOnline: onlineStatuses[idx] ?? false,
        assignedAt: a.assignedAt,
        lastMessage,
        lastMessageAt: latest?.createdAt ?? null,
        unreadCount: unreadByAssignment.get(a.id) ?? 0,
      };
    });

    // WhatsApp-style ordering: most recently messaged threads at the top
    threads.sort((a, b) => {
      const aTime = (a.lastMessageAt ?? a.assignedAt).getTime();
      const bTime = (b.lastMessageAt ?? b.assignedAt).getTime();
      return bTime - aTime;
    });

    return threads;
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
          where: { deletedForCounselor: false },
          orderBy: { createdAt: 'asc' },
          select: MESSAGE_RECORD_SELECT,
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
      this.prisma.counselorMessage.updateMany({
        where: {
          assignmentId: assignment.id,
          senderUserId: assignment.student.id,
          readAt: null,
        },
        data: { readAt: new Date() },
      }),
    ]);

    return {
      quota,
      student: {
        studentUserId: assignment.student.id,
        fullName: assignment.student.userProfile?.fullName ?? 'Student',
        profileImageUrl: this.resolveStudentPhotoForCounselor(
          assignment.student.id,
          assignment.student.userProfile?.profileImageUrl,
        ),
        email: assignment.student.email,
        mobileNumber: assignment.student.mobileNumber,
        isOnline,
      },
      messages: assignment.messages.map((m) =>
        this.counselorMessaging.toMessageDto(m, counselorUserId),
      ),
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
    options?: {
      replyToMessageId?: string;
      file?: Express.Multer.File;
    },
  ) {
    const body = bodyText.trim();
    const file = options?.file;
    if (!body && !file) {
      throw new AppException('Message or attachment cannot be empty', {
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

    const replyToMessageId = await this.counselorMessaging.validateReplyTarget(
      assignment.id,
      options?.replyToMessageId,
    );

    const created = await this.prisma.counselorMessage.create({
      data: {
        assignmentId: assignment.id,
        senderUserId: counselorUserId,
        body,
        replyToMessageId,
        ...(file
          ? {
              attachmentName: file.originalname || 'attachment',
              attachmentMimeType: file.mimetype || 'application/octet-stream',
              attachmentSizeBytes: BigInt(file.size ?? 0),
              attachmentStorageKey: file.filename,
            }
          : {}),
      },
      select: MESSAGE_RECORD_SELECT,
    });

    const dto = this.counselorMessaging.toMessageDto(created, counselorUserId);

    this.messagesGateway.emitNewMessage(studentUserId, {
      id: dto.id,
      senderUserId: dto.senderUserId,
      body: dto.body,
      createdAt: dto.createdAt,
      studentUserId,
      replyTo: dto.replyTo,
      attachment: dto.attachment,
      isDeletedForEveryone: dto.isDeletedForEveryone,
    });

    return dto;
  }

  async deleteStudentMessage(
    counselorUserId: string,
    studentUserId: string,
    messageId: string,
    scope: 'me' | 'everyone',
  ) {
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

    return this.counselorMessaging.deleteMessage({
      assignmentId: assignment.id,
      messageId,
      requesterUserId: counselorUserId,
      requesterRole: 'COUNSELOR',
      scope,
      studentUserId,
      counselorUserId,
    });
  }

  async getStudentMessageAttachment(
    counselorUserId: string,
    studentUserId: string,
    messageId: string,
  ) {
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

    return this.counselorMessaging.getAttachmentFile({
      assignmentId: assignment.id,
      messageId,
      requesterRole: 'COUNSELOR',
    });
  }

  async markStudentMessagesRead(
    counselorUserId: string,
    studentUserId: string,
  ) {
    const assignment = await this.prisma.counselorAssignment.findFirst({
      where: {
        counselorUserId,
        studentUserId,
        student: { deletedAt: null },
      },
      select: { id: true },
    });

    if (!assignment) {
      return { marked: 0 };
    }

    const res = await this.prisma.counselorMessage.updateMany({
      where: {
        assignmentId: assignment.id,
        senderUserId: studentUserId,
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    return { marked: res.count };
  }

  async getUnreadMessagesCount(counselorUserId: string) {
    const unreadCount = await this.prisma.counselorMessage.count({
      where: {
        assignment: {
          counselorUserId,
          student: { deletedAt: null },
        },
        senderUserId: { not: counselorUserId },
        readAt: null,
        deletedForCounselor: false,
        deletedForEveryoneAt: null,
      },
    });
    return { unreadCount };
  }

  async getStudentPhotoFile(counselorUserId: string, studentUserId: string) {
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

    const dir = join(process.cwd(), 'uploads', 'students', studentUserId);
    const mimeMap: Record<string, string> = {
      jpg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    };

    for (const ext of ['jpg', 'png', 'webp']) {
      const filePath = join(dir, `avatar.${ext}`);
      if (existsSync(filePath)) {
        return { filePath, mimeType: mimeMap[ext] ?? 'image/jpeg' };
      }
    }

    throw new AppException('Student profile photo not found', {
      statusCode: HttpStatus.NOT_FOUND,
      code: ErrorCode.NOT_FOUND,
    });
  }
}
