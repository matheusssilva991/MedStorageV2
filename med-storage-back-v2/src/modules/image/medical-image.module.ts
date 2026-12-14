import { Module } from '@nestjs/common';
import { ImageStorageService } from './image-storage.service';
import { MedicalImageController } from './medical-image.controller';
import { MedicalImageService } from './medical-image.service';

@Module({
  controllers: [MedicalImageController],
  providers: [MedicalImageService, ImageStorageService],
  exports: [ImageStorageService],
})
export class MedicalImageModule {}
