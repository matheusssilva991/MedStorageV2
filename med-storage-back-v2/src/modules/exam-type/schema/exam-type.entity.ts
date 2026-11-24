import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ExamTypeDocument = HydratedDocument<ExamType>;

@Schema({ timestamps: true })
export class ExamType {
  declare _id: Types.ObjectId;

  @Prop({ required: true, unique: true })
  name: string;
}

export const ExamTypeSchema = SchemaFactory.createForClass(ExamType);
