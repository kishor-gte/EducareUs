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
import { AdminCounselorMessagingService } from '../../infrastructure/realtime/admin-counselor-messaging.service';
import { createMessageAttachmentMulterOptions } from '../../infrastructure/realtime/counselor-messaging.service';
import {
  type AuthenticatedUser,
  CurrentUser,
  RequireRoles,
} from '../../common';
import {
  CounselorListUsersQueryDto,
  SendCounselorMessageDto,
} from './counselor.dto';
import { CounselorService } from './counselor.service';

@ApiTags('Counselor (Read-Only)')
@ApiBearerAuth('JWT-auth')
@RequireRoles('COUNSELOR')
@Controller({ path: 'counselor', version: '1' })
export class CounselorController {
  constructor(
    private readonly counselorService: CounselorService,
    private readonly adminCounselorMessaging: AdminCounselorMessagingService,
  ) {}

  @Get('users')
  @ApiOperation({
    summary:
      'Fetch users assigned/matched to the authenticated counselor (read-only)',
  })
  async listUsers(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: CounselorListUsersQueryDto,
  ) {
    return this.counselorService.listUsers(user.userId, query);
  }

  @Get('users/:id')
  @ApiOperation({
    summary:
      'Fetch single assigned user details (read-only) for counselor view',
  })
  async getUserDetail(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return {
      success: true,
      message: 'User details retrieved successfully',
      data: await this.counselorService.getUserDetail(user.userId, id),
    };
  }

  @Get('users/:id/photo')
  @ApiOperation({
    summary: 'Stream profile photo of an assigned student for counselor view',
  })
  async getUserPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const photo = await this.counselorService.getStudentPhotoFile(
      user.userId,
      id,
    );
    res.setHeader('Content-Type', photo.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    createReadStream(photo.filePath).pipe(res);
  }

  @Get('messages')
  @ApiOperation({
    summary: 'List message threads with assigned students',
  })
  async listMessageThreads(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Message threads retrieved successfully',
      data: await this.counselorService.listMessageThreads(user.userId),
    };
  }

  @Get('messages/unread-count')
  @ApiOperation({
    summary: 'Get total unread messages count for counselor',
  })
  async getUnreadMessagesCount(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Unread count retrieved successfully',
      data: await this.counselorService.getUnreadMessagesCount(user.userId),
    };
  }

  @Get('messages/:studentUserId')
  @ApiOperation({
    summary: 'Get messages with an assigned student',
  })
  async getStudentMessages(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentUserId', ParseUUIDPipe) studentUserId: string,
  ) {
    return {
      success: true,
      message: 'Messages retrieved successfully',
      data: await this.counselorService.getStudentMessages(
        user.userId,
        studentUserId,
      ),
    };
  }

  @Post('messages/:studentUserId')
  @ApiOperation({
    summary: 'Send a message to an assigned student',
  })
  async sendStudentMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentUserId', ParseUUIDPipe) studentUserId: string,
    @Body() dto: SendCounselorMessageDto,
  ) {
    return {
      success: true,
      message: 'Message sent successfully',
      data: await this.counselorService.sendStudentMessage(
        user.userId,
        studentUserId,
        dto.body ?? '',
        { replyToMessageId: dto.replyToMessageId },
      ),
    };
  }

  @Post('messages/:studentUserId/upload')
  @UseInterceptors(
    FileInterceptor('file', createMessageAttachmentMulterOptions()),
  )
  @ApiOperation({
    summary: 'Upload any file attachment to an assigned student chat',
  })
  async uploadStudentMessageAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentUserId', ParseUUIDPipe) studentUserId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() payload: { body?: string; replyToMessageId?: string },
  ) {
    return {
      success: true,
      message: 'Attachment sent successfully',
      data: await this.counselorService.sendStudentMessage(
        user.userId,
        studentUserId,
        payload?.body ?? '',
        {
          replyToMessageId: payload?.replyToMessageId,
          file,
        },
      ),
    };
  }

  @Post('messages/:studentUserId/read')
  @ApiOperation({
    summary: 'Mark student messages as read',
  })
  async markStudentMessagesRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentUserId', ParseUUIDPipe) studentUserId: string,
  ) {
    return {
      success: true,
      message: 'Messages marked as read',
      data: await this.counselorService.markStudentMessagesRead(
        user.userId,
        studentUserId,
      ),
    };
  }

  @Delete('messages/:studentUserId/:messageId')
  @ApiOperation({
    summary: 'Delete a message for me or for everyone',
  })
  async deleteStudentMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentUserId', ParseUUIDPipe) studentUserId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('scope') scope?: string,
  ) {
    return {
      success: true,
      message: 'Message deleted successfully',
      data: await this.counselorService.deleteStudentMessage(
        user.userId,
        studentUserId,
        messageId,
        scope === 'everyone' ? 'everyone' : 'me',
      ),
    };
  }

  @Get('messages/:studentUserId/attachments/:messageId')
  @ApiOperation({
    summary: 'Download or preview a chat attachment',
  })
  async getStudentMessageAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentUserId', ParseUUIDPipe) studentUserId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ) {
    const info = await this.counselorService.getStudentMessageAttachment(
      user.userId,
      studentUserId,
      messageId,
    );
    const disposition = download === '1' ? 'attachment' : 'inline';
    const safeFileName = encodeURIComponent(info.fileName);
    res.setHeader('Content-Type', info.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename*=UTF-8''${safeFileName}`,
    );
    createReadStream(info.filePath).pipe(res);
  }

  // =========================================================================
  // Counselor <-> Admin Direct Messaging
  // =========================================================================

  @Get('admin-messages')
  @ApiOperation({ summary: 'List Admin threads for the counselor' })
  async listAdminThreads(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Admin message threads retrieved successfully',
      data: await this.adminCounselorMessaging.listThreads(
        user.userId,
        'COUNSELOR',
      ),
    };
  }

  @Get('admin-messages/unread-count')
  @ApiOperation({ summary: 'Get unread Admin messages count for counselor' })
  async getAdminUnreadCount(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Unread count retrieved successfully',
      data: await this.adminCounselorMessaging.getUnreadCount(
        user.userId,
        'COUNSELOR',
      ),
    };
  }

  @Get('admin-messages/:adminUserId')
  @ApiOperation({ summary: 'Get messages with an Admin' })
  async getAdminMessages(
    @CurrentUser() user: AuthenticatedUser,
    @Param('adminUserId', ParseUUIDPipe) adminUserId: string,
  ) {
    return {
      success: true,
      message: 'Admin messages retrieved successfully',
      data: await this.adminCounselorMessaging.getMessages({
        adminUserId,
        counselorUserId: user.userId,
        viewerUserId: user.userId,
        viewerRole: 'COUNSELOR',
      }),
    };
  }

  @Post('admin-messages/:adminUserId')
  @ApiOperation({ summary: 'Send a message to an Admin' })
  async sendAdminMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('adminUserId', ParseUUIDPipe) adminUserId: string,
    @Body() dto: SendCounselorMessageDto,
  ) {
    return {
      success: true,
      message: 'Message sent successfully',
      data: await this.adminCounselorMessaging.sendMessage({
        adminUserId,
        counselorUserId: user.userId,
        senderUserId: user.userId,
        bodyText: dto.body ?? '',
        replyToMessageId: dto.replyToMessageId,
      }),
    };
  }

  @Post('admin-messages/:adminUserId/upload')
  @UseInterceptors(
    FileInterceptor('file', createMessageAttachmentMulterOptions()),
  )
  @ApiOperation({ summary: 'Upload any file attachment to an Admin chat' })
  async uploadAdminMessageAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('adminUserId', ParseUUIDPipe) adminUserId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() payload: { body?: string; replyToMessageId?: string },
  ) {
    return {
      success: true,
      message: 'Attachment sent successfully',
      data: await this.adminCounselorMessaging.sendMessage({
        adminUserId,
        counselorUserId: user.userId,
        senderUserId: user.userId,
        bodyText: payload?.body ?? '',
        replyToMessageId: payload?.replyToMessageId,
        file,
      }),
    };
  }

  @Post('admin-messages/:adminUserId/read')
  @ApiOperation({ summary: 'Mark Admin messages as read' })
  async markAdminMessagesRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('adminUserId', ParseUUIDPipe) adminUserId: string,
  ) {
    return {
      success: true,
      message: 'Messages marked as read',
      data: await this.adminCounselorMessaging.markRead({
        adminUserId,
        counselorUserId: user.userId,
        readerUserId: user.userId,
      }),
    };
  }

  @Delete('admin-messages/:adminUserId/:messageId')
  @ApiOperation({ summary: 'Delete an Admin message for me or for everyone' })
  async deleteAdminMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('adminUserId', ParseUUIDPipe) adminUserId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('scope') scope?: string,
  ) {
    return {
      success: true,
      message: 'Message deleted successfully',
      data: await this.adminCounselorMessaging.deleteMessage({
        adminUserId,
        counselorUserId: user.userId,
        messageId,
        requesterUserId: user.userId,
        requesterRole: 'COUNSELOR',
        scope: scope === 'everyone' ? 'everyone' : 'me',
      }),
    };
  }

  @Get('admin-messages/:adminUserId/attachments/:messageId')
  @ApiOperation({ summary: 'Download or preview an Admin chat attachment' })
  async getAdminMessageAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('adminUserId', ParseUUIDPipe) adminUserId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ) {
    const info = await this.adminCounselorMessaging.getAttachmentFile({
      adminUserId,
      counselorUserId: user.userId,
      messageId,
      requesterRole: 'COUNSELOR',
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

  // =========================================================================
  // Read-Only Information Hub (Colleges, Courses, Exams, Cutoffs)
  // =========================================================================

  @Get('catalog/institutions')
  @ApiOperation({
    summary:
      'List all active institutions (public and restricted/draft) for counselor reference',
  })
  async listCatalogInstitutions(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.counselorService.listCatalogInstitutions({
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('catalog/institutions/:id')
  @ApiOperation({
    summary: 'Get full read-only institution details for counselor sharing',
  })
  async getCatalogInstitutionDetail(@Param('id', ParseUUIDPipe) id: string) {
    return {
      success: true,
      message: 'Institution details retrieved successfully',
      data: await this.counselorService.getCatalogInstitutionDetail(id),
    };
  }

  @Get('catalog/universities')
  @ApiOperation({
    summary:
      'List all active universities (public and restricted/draft) for counselor reference',
  })
  async listCatalogUniversities(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.counselorService.listCatalogUniversities({
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('catalog/programmes')
  @ApiOperation({
    summary: 'List all active courses/programmes for counselor reference',
  })
  async listCatalogProgrammes(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.counselorService.listCatalogProgrammes({
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('catalog/examinations')
  @ApiOperation({
    summary: 'List all active examinations for counselor reference',
  })
  async listCatalogExaminations(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.counselorService.listCatalogExaminations({
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('catalog/cutoffs')
  @ApiOperation({
    summary: 'List historical cutoffs for counselor reference and sharing',
  })
  async listCatalogCutoffs(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.counselorService.listCatalogCutoffs({
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }
}
