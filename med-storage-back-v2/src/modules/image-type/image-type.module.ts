import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseSchema } from '../database/schema/database.entity';
import { ImageTypeController } from './image-type.controller';
import { ImageTypeService } from './image-type.service';
import { ImageTypeSchema } from './schema/image-type.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'imageType', schema: ImageTypeSchema },
      { name: 'database', schema: DatabaseSchema },
    ]),
  ],
  controllers: [ImageTypeController],
  providers: [ImageTypeService],
  exports: [ImageTypeService],
})
export class ImageTypeModule {}
