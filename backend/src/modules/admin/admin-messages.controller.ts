import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import {
  type AuthenticatedUser,
  CurrentUser,
  RequireAdminMfa,
  RequireRoles,
} from '../../common';
import { AdminCounselorMessagingService } from '../../infrastructure/realtime/admin-counselor-messaging.service';
import { createMessageAttachmentMulterOptions } from '../../infrastructure/realtime/counselor-messaging.service';
import { SendCounselorMessageDto } from '../counselor/counselor.dto';

@ApiTags('Administrator - Counselor Messages')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/counselor-messages', version: '1' })
export class AdminMessagesController {
  constructor(
    private readonly adminCounselorMessaging: AdminCounselorMessagingService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List Counselor threads for the admin' })
  async listThreads(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Counselor message threads retrieved successfully',
      data: await this.adminCounselorMessaging.listThreads(
        user.userId,
        'ADMIN',
      ),
    };
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread Counselor messages count for admin' })
  async getUnreadCount(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Unread count retrieved successfully',
      data: await this.adminCounselorMessaging.getUnreadCount(
        user.userId,
        'ADMIN',
      ),
    };
  }

  @Get(':counselorUserId')
  @ApiOperation({ summary: 'Get messages with a Counselor' })
  async getMessages(
    @CurrentUser() user: AuthenticatedUser,
    @Param('counselorUserId', ParseUUIDPipe) counselorUserId: string,
  ) {
    return {
      success: true,
      message: 'Messages retrieved successfully',
      data: await this.adminCounselorMessaging.getMessages({
        adminUserId: user.userId,
        counselorUserId,
        viewerUserId: user.userId,
        viewerRole: 'ADMIN',
      }),
    };
  }

  @Post(':counselorUserId')
  @ApiOperation({ summary: 'Send a message to a Counselor' })
  async sendMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('counselorUserId', ParseUUIDPipe) counselorUserId: string,
    @Body() dto: SendCounselorMessageDto,
  ) {
    return {
      success: true,
      message: 'Message sent successfully',
      data: await this.adminCounselorMessaging.sendMessage({
        adminUserId: user.userId,
        counselorUserId,
        senderUserId: user.userId,
        bodyText: dto.body ?? '',
        replyToMessageId: dto.replyToMessageId,
      }),
    };
  }

  @Post(':counselorUserId/upload')
  @UseInterceptors(
    FileInterceptor('file', createMessageAttachmentMulterOptions()),
  )
  @ApiOperation({ summary: 'Upload any file attachment to a Counselor chat' })
  async uploadAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('counselorUserId', ParseUUIDPipe) counselorUserId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() payload: { body?: string; replyToMessageId?: string },
  ) {
    return {
      success: true,
      message: 'Attachment sent successfully',
      data: await this.adminCounselorMessaging.sendMessage({
        adminUserId: user.userId,
        counselorUserId,
        senderUserId: user.userId,
        bodyText: payload?.body ?? '',
        replyToMessageId: payload?.replyToMessageId,
        file,
      }),
    };
  }

  @Post(':counselorUserId/read')
  @ApiOperation({ summary: 'Mark Counselor messages as read' })
  async markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('counselorUserId', ParseUUIDPipe) counselorUserId: string,
  ) {
    return {
      success: true,
      message: 'Messages marked as read',
      data: await this.adminCounselorMessaging.markRead({
        adminUserId: user.userId,
        counselorUserId,
        readerUserId: user.userId,
      }),
    };
  }

  @Delete(':counselorUserId/:messageId')
  @ApiOperation({
    summary: 'Delete a Counselor message for me or for everyone',
  })
  async deleteMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('counselorUserId', ParseUUIDPipe) counselorUserId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('scope') scope?: string,
  ) {
    return {
      success: true,
      message: 'Message deleted successfully',
      data: await this.adminCounselorMessaging.deleteMessage({
        adminUserId: user.userId,
        counselorUserId,
        messageId,
        requesterUserId: user.userId,
        requesterRole: 'ADMIN',
        scope: scope === 'everyone' ? 'everyone' : 'me',
      }),
    };
  }

  @Get(':counselorUserId/attachments/:messageId')
  @ApiOperation({ summary: 'Download or preview a Counselor chat attachment' })
  async getAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('counselorUserId', ParseUUIDPipe) counselorUserId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ) {
    const info = await this.adminCounselorMessaging.getAttachmentFile({
      adminUserId: user.userId,
      counselorUserId,
      messageId,
      requesterRole: 'ADMIN',
    });
    const disposition = download === '1' ? 'attachment' : 'inline';
    const safeFileName = encodeURIComponent(info.fileName);
    res.setHeader('Content-Type', info.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename*=UTF-8''${safeFileName}`,
    );
    createReadStream(info.filePath).pipe(res);
  }
}
