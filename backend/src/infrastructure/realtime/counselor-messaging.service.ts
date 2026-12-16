import { HttpStatus, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { diskStorage } from 'multer';
import { ErrorCode } from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import { PrismaService } from '../database/prisma.service';
import { MessagesGateway } from './messages.gateway';

export const MESSAGE_ATTACHMENT_DIR = resolve(
  process.cwd(),
  'storage',
  'message-attachments',
);

export function createMessageAttachmentMulterOptions() {
  if (!existsSync(MESSAGE_ATTACHMENT_DIR)) {
    mkdirSync(MESSAGE_ATTACHMENT_DIR, { recursive: true });
  }

  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        if (!existsSync(MESSAGE_ATTACHMENT_DIR)) {
          mkdirSync(MESSAGE_ATTACHMENT_DIR, { recursive: true });
        }
        cb(null, MESSAGE_ATTACHMENT_DIR);
      },
      filename: (_req, file, cb) => {
        const rawExt = extname(file.originalname || '').slice(0, 16);
        const safeExt = /^[.a-zA-Z0-9_-]+$/.test(rawExt) ? rawExt : '';
        cb(null, `${randomUUID()}${safeExt}`);
      },
    }),
  };
}

export const MESSAGE_RECORD_SELECT = {
  id: true,
  senderUserId: true,
  body: true,
  replyToMessageId: true,
  attachmentName: true,
  attachmentMimeType: true,
  attachmentSizeBytes: true,
  attachmentStorageKey: true,
  deletedForStudent: true,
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

export interface MessageDto {
  id: string;
  senderUserId: string;
  isMine: boolean;
  body: string;
  createdAt: Date;
  isDeletedForEveryone: boolean;
  replyTo: {
    id: string;
    senderUserId: string;
    body: string;
    attachmentName: string | null;
    isDeletedForEveryone: boolean;
  } | null;
  attachment: {
    name: string;
    mimeType: string;
    sizeBytes: number;
  } | null;
}

@Injectable()
export class CounselorMessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly messagesGateway: MessagesGateway,
  ) {}

  toMessageDto(
    row: {
      id: string;
      senderUserId: string;
      body: string;
      attachmentName: string | null;
      attachmentMimeType: string | null;
      attachmentSizeBytes: bigint | null;
      deletedForEveryoneAt: Date | null;
      createdAt: Date;
      replyToMessage: {
        id: string;
        senderUserId: string;
        body: string;
        attachmentName: string | null;
        deletedForEveryoneAt: Date | null;
      } | null;
    },
    viewerUserId: string,
  ): MessageDto {
    const isDeletedForEveryone = Boolean(row.deletedForEveryoneAt);
    return {
      id: row.id,
      senderUserId: row.senderUserId,
      isMine: row.senderUserId === viewerUserId,
      body: isDeletedForEveryone ? '' : row.body,
      createdAt: row.createdAt,
      isDeletedForEveryone,
      replyTo: row.replyToMessage
        ? {
            id: row.replyToMessage.id,
            senderUserId: row.replyToMessage.senderUserId,
            body: row.replyToMessage.deletedForEveryoneAt
              ? ''
              : row.replyToMessage.body,
            attachmentName: row.replyToMessage.deletedForEveryoneAt
              ? null
              : row.replyToMessage.attachmentName,
            isDeletedForEveryone: Boolean(
              row.replyToMessage.deletedForEveryoneAt,
            ),
          }
        : null,
      attachment:
        !isDeletedForEveryone && row.attachmentName
          ? {
              name: row.attachmentName,
              mimeType: row.attachmentMimeType || 'application/octet-stream',
              sizeBytes: Number(row.attachmentSizeBytes ?? 0),
            }
          : null,
    };
  }

  async validateReplyTarget(
    assignmentId: string,
    replyToMessageId?: string | null,
  ): Promise<string | null> {
    if (!replyToMessageId) return null;
    const target = await this.prisma.counselorMessage.findFirst({
      where: { id: replyToMessageId, assignmentId },
      select: { id: true },
    });
    if (!target) {
      throw new AppException('Reply target message not found in this chat', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }
    return target.id;
  }

  async deleteMessage(params: {
    assignmentId: string;
    messageId: string;
    requesterUserId: string;
    requesterRole: 'STUDENT' | 'COUNSELOR';
    scope: 'me' | 'everyone';
    studentUserId: string;
    counselorUserId: string;
  }) {
    const msg = await this.prisma.counselorMessage.findFirst({
      where: { id: params.messageId, assignmentId: params.assignmentId },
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
        await this.prisma.counselorMessage.update({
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
          const fullPath = join(MESSAGE_ATTACHMENT_DIR, safeName);
          await unlink(fullPath).catch(() => undefined);
        }
      }

      this.messagesGateway.emitMessageDeleted(
        [params.studentUserId, params.counselorUserId],
        {
          id: msg.id,
          scope: 'everyone',
          studentUserId: params.studentUserId,
        },
      );

      return { id: msg.id, scope: 'everyone' as const };
    }

    await this.prisma.counselorMessage.update({
      where: { id: msg.id },
      data:
        params.requesterRole === 'STUDENT'
          ? { deletedForStudent: true }
          : { deletedForCounselor: true },
    });

    this.messagesGateway.emitMessageDeleted([params.requesterUserId], {
      id: msg.id,
      scope: 'me',
      studentUserId: params.studentUserId,
    });

    return { id: msg.id, scope: 'me' as const };
  }

  async getAttachmentFile(params: {
    assignmentId: string;
    messageId: string;
    requesterRole: 'STUDENT' | 'COUNSELOR';
  }) {
    const msg = await this.prisma.counselorMessage.findFirst({
      where: {
        id: params.messageId,
        assignmentId: params.assignmentId,
        deletedForEveryoneAt: null,
        ...(params.requesterRole === 'STUDENT'
          ? { deletedForStudent: false }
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
}
