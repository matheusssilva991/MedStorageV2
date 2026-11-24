import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExamTypeSchema } from '../exam-type/schema/exam-type.entity';
import { ImageTypeSchema } from '../image-type/schema/image-type.entity';
import { DatabaseController } from './database.controller';
import { DatabaseService } from './database.service';
import { DatabaseSchema } from './schema/database.entity';
import { SolicitationSchema } from '../solicitation/schema/solicitation.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'database', schema: DatabaseSchema },
      { name: 'examType', schema: ExamTypeSchema },
      { name: 'imageType', schema: ImageTypeSchema },
      { name: 'solicitation', schema: SolicitationSchema },
    ]),
  ],
  controllers: [DatabaseController],
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
