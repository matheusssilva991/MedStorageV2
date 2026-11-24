import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseSchema } from '../database/schema/database.entity';
import { ExamTypeController } from './exam-type.controller';
import { ExamTypeService } from './exam-type.service';
import { ExamTypeSchema } from './schema/exam-type.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'examType', schema: ExamTypeSchema },
      { name: 'database', schema: DatabaseSchema },
    ]),
  ],
  controllers: [ExamTypeController],
  providers: [ExamTypeService],
  exports: [ExamTypeService],
})
export class ExamTypeModule {}
