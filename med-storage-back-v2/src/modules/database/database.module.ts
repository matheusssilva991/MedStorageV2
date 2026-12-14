import { Module } from '@nestjs/common';
import { MedicalImageModule } from '../image/medical-image.module';
import { DatabaseController } from './database.controller';
import { DatabaseService } from './database.service';

@Module({
  imports: [MedicalImageModule],
  controllers: [DatabaseController],
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
