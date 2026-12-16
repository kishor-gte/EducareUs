import { HttpStatus, Injectable } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { ErrorCode } from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import { PrismaService } from '../database/prisma.service';
import {
  CounselorMessagingService,
  MESSAGE_ATTACHMENT_DIR,
} from './counselor-messaging.service';
import { MessagesGateway } from './messages.gateway';

const ADMIN_COUNSELOR_MESSAGE_SELECT = {
  id: true,
  senderUserId: true,
  body: true,
  replyToMessageId: true,
  attachmentName: true,
  attachmentMimeType: true,
  attachmentSizeBytes: true,
  attachmentStorageKey: true,
  deletedForAdmin: true,
  deletedForCounselor: true,
  deletedForEveryoneAt: true,
  createdAt: true,
  replyToMessage: {
    select: {
      id: true,
      senderUserId: true,
      body: true,
      attachmentName: true,
      deletedForEveryoneAt: true,
    },
  },
} as const;

@Injectable()
export class AdminCounselorMessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly messagesGateway: MessagesGateway,
    private readonly counselorMessaging: CounselorMessagingService,
  ) {}

  private async verifyStaffPair(adminUserId: string, counselorUserId: string) {
    const [adminUser, counselorUser] = await Promise.all([
      this.prisma.user.findFirst({
        where: {
          id: adminUserId,
          deletedAt: null,
          accountStatus: 'ACTIVE',
          role: { code: 'ADMIN' },
        },
        select: {
          id: true,
          email: true,
          mobileNumber: true,
          userProfile: { select: { fullName: true } },
        },
      }),
      this.prisma.user.findFirst({
        where: {
          id: counselorUserId,
          deletedAt: null,
          accountStatus: 'ACTIVE',
          role: { code: 'COUNSELOR' },
        },
        select: {
          id: true,
          email: true,
          mobileNumber: true,
          userProfile: { select: { fullName: true } },
        },
      }),
    ]);

    if (!adminUser) {
      throw new AppException('Admin user not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (!counselorUser) {
      throw new AppException('Counselor user not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return { adminUser, counselorUser };
  }

  async listThreads(viewerUserId: string, viewerRole: 'ADMIN' | 'COUNSELOR') {
    const peerRoleCode = viewerRole === 'ADMIN' ? 'COUNSELOR' : 'ADMIN';
    const peers = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        accountStatus: 'ACTIVE',
        role: { code: peerRoleCode },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        mobileNumber: true,
        createdAt: true,
        userProfile: { select: { fullName: true } },
      },
    });

    const peerIds = peers.map((p) => p.id);
    if (peerIds.length === 0) return [];

    const [onlineStatuses, latestMessages, unreadRows] = await Promise.all([
      Promise.all(
        peers.map((p) => this.messagesGateway.isParticipantOnline(p.id)),
      ),
      this.prisma.adminCounselorMessage.findMany({
        where:
          viewerRole === 'ADMIN'
            ? {
                adminUserId: viewerUserId,
                counselorUserId: { in: peerIds },
                deletedForAdmin: false,
              }
            : {
                counselorUserId: viewerUserId,
                adminUserId: { in: peerIds },
                deletedForCounselor: false,
              },
        orderBy: { createdAt: 'desc' },
        select: {
          adminUserId: true,
          counselorUserId: true,
          body: true,
          attachmentName: true,
          deletedForEveryoneAt: true,
          createdAt: true,
        },
      }),
      this.prisma.adminCounselorMessage.groupBy({
        by: [viewerRole === 'ADMIN' ? 'counselorUserId' : 'adminUserId'],
        where:
          viewerRole === 'ADMIN'
            ? {
                adminUserId: viewerUserId,
                counselorUserId: { in: peerIds },
                senderUserId: { not: viewerUserId },
                readAt: null,
                deletedForAdmin: false,
                deletedForEveryoneAt: null,
              }
            : {
                counselorUserId: viewerUserId,
                adminUserId: { in: peerIds },
                senderUserId: { not: viewerUserId },
                readAt: null,
                deletedForCounselor: false,
                deletedForEveryoneAt: null,
              },
        _count: { _all: true },
      }),
    ]);

    const latestByPeer = new Map<
      string,
      {
        body: string;
        attachmentName: string | null;
        deletedForEveryoneAt: Date | null;
        createdAt: Date;
      }
    >();
    for (const msg of latestMessages) {
      const peerId =
        viewerRole === 'ADMIN' ? msg.counselorUserId : msg.adminUserId;
      if (!latestByPeer.has(peerId)) {
        latestByPeer.set(peerId, msg);
      }
    }

    const unreadByPeer = new Map<string, number>();
    for (const row of unreadRows) {
      const peerId =
        viewerRole === 'ADMIN'
          ? (row as { counselorUserId: string }).counselorUserId
          : (row as { adminUserId: string }).adminUserId;
      unreadByPeer.set(peerId, row._count._all);
    }

    const threads = peers.map((p, idx) => {
      const latest = latestByPeer.get(p.id);
      const lastMessage = latest
        ? latest.deletedForEveryoneAt
          ? 'This message was deleted'
          : latest.body ||
            (latest.attachmentName
              ? `Attachment: ${latest.attachmentName}`
              : null)
        : null;

      return {
        peerUserId: p.id,
        fullName:
          p.userProfile?.fullName ??
          (peerRoleCode === 'ADMIN' ? 'Admin' : 'Counselor'),
        email: p.email,
        mobileNumber: p.mobileNumber,
        isOnline: onlineStatuses[idx] ?? false,
        createdAt: p.createdAt,
        lastMessage,
        lastMessageAt: latest?.createdAt ?? null,
        unreadCount: unreadByPeer.get(p.id) ?? 0,
      };
    });

    threads.sort((a, b) => {
      const aTime = (a.lastMessageAt ?? a.createdAt).getTime();
      const bTime = (b.lastMessageAt ?? b.createdAt).getTime();
      return bTime - aTime;
    });

    return threads;
  }

  async getMessages(params: {
    adminUserId: string;
    counselorUserId: string;
    viewerUserId: string;
    viewerRole: 'ADMIN' | 'COUNSELOR';
  }) {
    const { adminUser, counselorUser } = await this.verifyStaffPair(
      params.adminUserId,
      params.counselorUserId,
    );
    const peer = params.viewerRole === 'ADMIN' ? counselorUser : adminUser;

    const [messages, isOnline] = await Promise.all([
      this.prisma.adminCounselorMessage.findMany({
        where: {
          adminUserId: params.adminUserId,
          counselorUserId: params.counselorUserId,
          ...(params.viewerRole === 'ADMIN'
            ? { deletedForAdmin: false }
            : { deletedForCounselor: false }),
        },
        orderBy: { createdAt: 'asc' },
        select: ADMIN_COUNSELOR_MESSAGE_SELECT,
      }),
      this.messagesGateway.isParticipantOnline(peer.id),
      this.prisma.adminCounselorMessage.updateMany({
        where: {
          adminUserId: params.adminUserId,
          counselorUserId: params.counselorUserId,
          senderUserId: { not: params.viewerUserId },
          readAt: null,
        },
        data: { readAt: new Date() },
      }),
    ]);

    return {
      peer: {
        userId: peer.id,
        fullName:
          peer.userProfile?.fullName ??
          (params.viewerRole === 'ADMIN' ? 'Counselor' : 'Admin'),
        email: peer.email,
        mobileNumber: peer.mobileNumber,
        isOnline,
      },
      messages: messages.map((m) =>
        this.counselorMessaging.toMessageDto(m, params.viewerUserId),
      ),
    };
  }

  async sendMessage(params: {
    adminUserId: string;
    counselorUserId: string;
    senderUserId: string;
    bodyText: string;
    replyToMessageId?: string;
    file?: Express.Multer.File;
  }) {
    const body = params.bodyText.trim();
    const file = params.file;
    if (!body && !file) {
      throw new AppException('Message or attachment cannot be empty', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    await this.verifyStaffPair(params.adminUserId, params.counselorUserId);

    let replyToId: string | null = null;
    if (params.replyToMessageId) {
      const target = await this.prisma.adminCounselorMessage.findFirst({
        where: {
          id: params.replyToMessageId,
          adminUserId: params.adminUserId,
          counselorUserId: params.counselorUserId,
        },
        select: { id: true },
      });
      if (!target) {
        throw new AppException('Reply target message not found in this chat', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        });
      }
      replyToId = target.id;
    }

    const created = await this.prisma.adminCounselorMessage.create({
      data: {
        adminUserId: params.adminUserId,
        counselorUserId: params.counselorUserId,
        senderUserId: params.senderUserId,
        body,
        replyToMessageId: replyToId,
        ...(file
          ? {
              attachmentName: file.originalname || 'attachment',
              attachmentMimeType: file.mimetype || 'application/octet-stream',
              attachmentSizeBytes: BigInt(file.size ?? 0),
              attachmentStorageKey: file.filename,
            }
          : {}),
      },
      select: ADMIN_COUNSELOR_MESSAGE_SELECT,
    });

    const dto = this.counselorMessaging.toMessageDto(
      created,
      params.senderUserId,
    );
    const recipientUserId =
      params.senderUserId === params.adminUserId
        ? params.counselorUserId
        : params.adminUserId;

    this.messagesGateway.emitAdminCounselorMessage(recipientUserId, {
      id: dto.id,
      senderUserId: dto.senderUserId,
      body: dto.body,
      createdAt: dto.createdAt,
      replyTo: dto.replyTo,
      attachment: dto.attachment,
      isDeletedForEveryone: dto.isDeletedForEveryone,
      adminUserId: params.adminUserId,
      counselorUserId: params.counselorUserId,
    });

    return dto;
  }

  async deleteMessage(params: {
    adminUserId: string;
    counselorUserId: string;
    messageId: string;
    requesterUserId: string;
    requesterRole: 'ADMIN' | 'COUNSELOR';
    scope: 'me' | 'everyone';
  }) {
    const msg = await this.prisma.adminCounselorMessage.findFirst({
      where: {
        id: params.messageId,
        adminUserId: params.adminUserId,
        counselorUserId: params.counselorUserId,
      },
      select: {
        id: true,
        senderUserId: true,
        attachmentStorageKey: true,
        deletedForEveryoneAt: true,
      },
    });

    if (!msg) {
      throw new AppException('Message not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (params.scope === 'everyone') {
      if (msg.senderUserId !== params.requesterUserId) {
        throw new AppException(
          'Only the sender can delete a message for everyone.',
          {
            statusCode: HttpStatus.FORBIDDEN,
            code: ErrorCode.FORBIDDEN,
          },
        );
      }

      if (!msg.deletedForEveryoneAt) {
        await this.prisma.adminCounselorMessage.update({
          where: { id: msg.id },
          data: {
            body: '',
            attachmentName: null,
            attachmentMimeType: null,
            attachmentSizeBytes: null,
            attachmentStorageKey: null,
            deletedForEveryoneAt: new Date(),
            deletedByUserId: params.requesterUserId,
          },
        });

        if (msg.attachmentStorageKey) {
          const safeName = basename(msg.attachmentStorageKey);
          await unlink(join(MESSAGE_ATTACHMENT_DIR, safeName)).catch(
            () => undefined,
          );
        }
      }

      this.messagesGateway.emitAdminCounselorMessageDeleted(
        [params.adminUserId, params.counselorUserId],
        {
          id: msg.id,
          scope: 'everyone',
          adminUserId: params.adminUserId,
          counselorUserId: params.counselorUserId,
        },
      );

      return { id: msg.id, scope: 'everyone' as const };
    }

    await this.prisma.adminCounselorMessage.update({
      where: { id: msg.id },
      data:
        params.requesterRole === 'ADMIN'
          ? { deletedForAdmin: true }
          : { deletedForCounselor: true },
    });

    this.messagesGateway.emitAdminCounselorMessageDeleted(
      [params.requesterUserId],
      {
        id: msg.id,
        scope: 'me',
        adminUserId: params.adminUserId,
        counselorUserId: params.counselorUserId,
      },
    );

    return { id: msg.id, scope: 'me' as const };
  }

  async getAttachmentFile(params: {
    adminUserId: string;
    counselorUserId: string;
    messageId: string;
    requesterRole: 'ADMIN' | 'COUNSELOR';
  }) {
    const msg = await this.prisma.adminCounselorMessage.findFirst({
      where: {
        id: params.messageId,
        adminUserId: params.adminUserId,
        counselorUserId: params.counselorUserId,
        deletedForEveryoneAt: null,
        ...(params.requesterRole === 'ADMIN'
          ? { deletedForAdmin: false }
          : { deletedForCounselor: false }),
      },
      select: {
        attachmentName: true,
        attachmentMimeType: true,
        attachmentStorageKey: true,
      },
    });

    if (!msg || !msg.attachmentStorageKey || !msg.attachmentName) {
      throw new AppException('Attachment not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const safeKey = basename(msg.attachmentStorageKey);
    const filePath = join(MESSAGE_ATTACHMENT_DIR, safeKey);
    if (!existsSync(filePath)) {
      throw new AppException('Attachment file is missing on server', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      filePath,
      fileName: msg.attachmentName,
      mimeType: msg.attachmentMimeType || 'application/octet-stream',
    };
  }

  async markRead(params: {
    adminUserId: string;
    counselorUserId: string;
    readerUserId: string;
  }) {
    const res = await this.prisma.adminCounselorMessage.updateMany({
      where: {
        adminUserId: params.adminUserId,
        counselorUserId: params.counselorUserId,
        senderUserId: { not: params.readerUserId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });
    return { marked: res.count };
  }

  async getUnreadCount(
    viewerUserId: string,
    viewerRole: 'ADMIN' | 'COUNSELOR',
  ) {
    const unreadCount = await this.prisma.adminCounselorMessage.count({
      where:
        viewerRole === 'ADMIN'
          ? {
              adminUserId: viewerUserId,
              senderUserId: { not: viewerUserId },
              readAt: null,
              deletedForAdmin: false,
              deletedForEveryoneAt: null,
            }
          : {
              counselorUserId: viewerUserId,
              senderUserId: { not: viewerUserId },
              readAt: null,
              deletedForCounselor: false,
              deletedForEveryoneAt: null,
            },
    });
    return { unreadCount };
  }
}
