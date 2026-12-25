import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common';
import { ScholarshipExamQueryDto } from '../dto/scholarship-exams.dto';
import { ScholarshipExamService } from '../services/scholarship-exam.service';
import { ScholarshipTaxonomyService } from '../services/scholarship-taxonomy.service';

@ApiTags('Public — Scholarship Examinations')
@Public()
@Controller({ path: 'public/scholarship-exams', version: '1' })
export class PublicScholarshipExamsController {
  constructor(
    private readonly examService: ScholarshipExamService,
    private readonly taxonomyService: ScholarshipTaxonomyService,
  ) {}

  @Get('categories')
  @ApiOperation({ summary: 'List active scholarship exam categories' })
  listCategories() {
    return this.taxonomyService.listTaxonomy();
  }

  @Get()
  @ApiOperation({ summary: 'Discover published scholarship examinations' })
  listExams(@Query() query: ScholarshipExamQueryDto) {
    return this.examService.listPublicExams(query);
  }

  @Get(':identifier')
  @ApiOperation({
    summary: 'View public scholarship exam details by slug or ID',
  })
  getExam(@Param('identifier') identifier: string) {
    return this.examService.getPublicExamBySlugOrId(identifier);
  }

  @Get(':examId/leaderboard')
  @ApiOperation({ summary: 'View privacy-safe published leaderboard' })
  getLeaderboard(@Param('examId', ParseUUIDPipe) examId: string) {
    return this.examService.getPublicLeaderboard(examId);
  }
}
