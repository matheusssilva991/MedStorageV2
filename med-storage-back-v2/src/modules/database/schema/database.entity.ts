import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type DatabaseDocument = HydratedDocument<Database>;

@Schema({ timestamps: true })
export class Database {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: 'examType',
  })
  examType: Types.ObjectId;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true, type: [Number] })
  imageQuality: number[];

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: 'imageType',
  })
  imageType: Types.ObjectId;

  @Prop({ required: false, default: '' })
  url: string;

  @Prop({ required: false, default: '' })
  path: string;

  @Prop({ required: false, default: [] })
  images: Array<object>;
}

export const DatabaseSchema = SchemaFactory.createForClass(Database);
