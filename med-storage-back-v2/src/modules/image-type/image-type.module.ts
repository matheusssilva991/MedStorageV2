import { Module } from '@nestjs/common';
import { ImageTypeController } from './image-type.controller';
import { ImageTypeService } from './image-type.service';

@Module({
  controllers: [ImageTypeController],
  providers: [ImageTypeService],
  exports: [ImageTypeService],
})
export class ImageTypeModule {}
