import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequirePermissions,
  RequireRoles,
  RequireVerifiedAccount,
} from '../../common';
import { ShortlistEntityType } from '../../generated/prisma/client';
import {
  CreateShortlistCollectionDto,
  CreateShortlistItemDto,
  ListShortlistQueryDto,
  UpdateShortlistCollectionDto,
  UpdateShortlistItemDto,
} from './dto/shortlist.dto';
import { ShortlistService } from './shortlist.service';

@ApiTags('Student Shortlist')
@ApiBearerAuth('JWT-auth')
@RequireRoles('STUDENT')
@RequireVerifiedAccount()
@Controller({ path: 'students/me/shortlist', version: '1' })
export class ShortlistController {
  constructor(private readonly shortlistService: ShortlistService) {}

  @Get('summary')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Get authenticated student shortlist summary' })
  @ApiOkResponse({ description: 'Shortlist summary retrieved' })
  async getSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.shortlistService.getSummary(user.userId);
  }

  @Get()
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary:
      'List saved opportunities with filters, search, sorting and pagination',
  })
  @ApiOkResponse({ description: 'Saved shortlist items retrieved' })
  async listItems(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListShortlistQueryDto,
  ) {
    return this.shortlistService.listItems(user.userId, query);
  }

  @Post()
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Save an educational opportunity to shortlist' })
  @ApiCreatedResponse({
    description: 'Saved item created or returned idempotently',
  })
  async saveItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateShortlistItemDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.shortlistService.saveItem(user.userId, dto, correlationId);
  }

  @Patch(':id')
  @RequirePermissions('students.update_own')
  @ApiOperation({
    summary: 'Update priority, notes, or collection of a saved item',
  })
  @ApiOkResponse({ description: 'Shortlist item updated' })
  async updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateShortlistItemDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.shortlistService.updateItem(
      user.userId,
      id,
      dto,
      correlationId,
    );
  }

  @Delete('by-entity/:entityType/:entityId')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Remove a saved item by entityType and entityId' })
  @ApiOkResponse({ description: 'Shortlist item removed by entity' })
  async removeByEntity(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entityType', new ParseEnumPipe(ShortlistEntityType))
    entityType: ShortlistEntityType,
    @Param('entityId', ParseUUIDPipe) entityId: string,
    @CorrelationId() correlationId: string,
  ) {
    return this.shortlistService.removeByEntity(
      user.userId,
      entityType,
      entityId,
      correlationId,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Remove an owned saved item by ID' })
  @ApiOkResponse({ description: 'Shortlist item removed' })
  async removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @CorrelationId() correlationId: string,
  ) {
    return this.shortlistService.removeItem(user.userId, id, correlationId);
  }

  @Get('collections')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'List authenticated student shortlist collections' })
  @ApiOkResponse({ description: 'Collections retrieved' })
  async listCollections(@CurrentUser() user: AuthenticatedUser) {
    return this.shortlistService.listCollections(user.userId);
  }

  @Post('collections')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Create a personal shortlist collection' })
  @ApiCreatedResponse({ description: 'Collection created' })
  async createCollection(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateShortlistCollectionDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.shortlistService.createCollection(
      user.userId,
      dto,
      correlationId,
    );
  }

  @Patch('collections/:collectionId')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Rename or update an owned shortlist collection' })
  @ApiOkResponse({ description: 'Collection updated' })
  async updateCollection(
    @CurrentUser() user: AuthenticatedUser,
    @Param('collectionId', ParseUUIDPipe) collectionId: string,
    @Body() dto: UpdateShortlistCollectionDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.shortlistService.updateCollection(
      user.userId,
      collectionId,
      dto,
      correlationId,
    );
  }

  @Delete('collections/:collectionId')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('students.update_own')
  @ApiOperation({
    summary: 'Delete an owned shortlist collection without deleting items',
  })
  @ApiOkResponse({ description: 'Collection deleted' })
  async deleteCollection(
    @CurrentUser() user: AuthenticatedUser,
    @Param('collectionId', ParseUUIDPipe) collectionId: string,
    @CorrelationId() correlationId: string,
  ) {
    return this.shortlistService.deleteCollection(
      user.userId,
      collectionId,
      correlationId,
    );
  }
}
