import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
  constructor(private readonly counselorService: CounselorService) {}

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
        dto.body,
      ),
    };
  }
}
