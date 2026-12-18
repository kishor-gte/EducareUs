import { Module } from '@nestjs/common';
import { AdminCmsController } from './admin-cms.controller';
import { CmsService } from './cms.service';
import { PublicCmsController } from './public-cms.controller';

@Module({
  controllers: [AdminCmsController, PublicCmsController],
  providers: [CmsService],
  exports: [CmsService],
})
export class CmsModule {}
