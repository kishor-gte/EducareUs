import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { StudentsModule } from '../students/students.module';
import { CareersAiService } from './careers-ai.service';
import { CareersController } from './careers.controller';
import { CareersService } from './careers.service';
import { StudentCareersController } from './student-careers.controller';

@Module({
  imports: [AiModule, StudentsModule],
  controllers: [CareersController, StudentCareersController],
  providers: [CareersService, CareersAiService],
  exports: [CareersService, CareersAiService],
})
export class CareersModule {}
