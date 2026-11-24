import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { matchDatabaseReferences } from '../database/database-references';
import { Database } from '../database/schema/database.entity';
import { listOptions, literalSearch } from '../../list-query';
import { CreateExamTypeDto } from './dto/create-exam-type.dto';
import { ExamTypeFilterDto } from './dto/exam-type.filter.dto';
import { UpdateExamTypeDto } from './dto/update-exam-type.dto';
import { ExamType } from './schema/exam-type.entity';

@Injectable()
export class ExamTypeService {
  constructor(
    @InjectModel('examType') private examTypeModel: Model<ExamType>,
    @InjectModel('database') private readonly databaseModel: Model<Database>,
  ) {}

  async create(data: CreateExamTypeDto) {
    // verifica se o tipo de exame já existe
    await this.examTypeAlreadyExists(data.name);

    const examType = new this.examTypeModel(data);
    return await examType.save();
  }

  async findAll() {
    return await this.examTypeModel.find().exec();
  }

  async findAllWithFilter(query: ExamTypeFilterDto) {
    const filter = query.name ? { name: literalSearch(query.name) } : {};
    return this.examTypeModel
      .find(
        filter,
        null,
        listOptions(query, 'name', ['name', 'createdAt', 'updatedAt']),
      )
      .exec();
  }

  async findOne(id: Types.ObjectId) {
    const examType = await this.examTypeModel.findById(id).exec();

    if (!examType) {
      throw new NotFoundException('Tipo de exame não encontrado.');
    }

    return examType;
  }

  async update(id: Types.ObjectId, data: UpdateExamTypeDto) {
    const examType = await this.findOne(id);

    if (data.name !== undefined && examType.name !== data.name) {
      // verifica se o tipo de exame já existe
      await this.examTypeAlreadyExists(data.name);
    }

    return await this.examTypeModel
      .findByIdAndUpdate(
        id,
        { $set: data },
        { returnDocument: 'after', runValidators: true },
      )
      .exec();
  }

  async remove(id: Types.ObjectId) {
    if (
      await this.databaseModel.exists(matchDatabaseReferences('examType', [id]))
    ) {
      throw new BadRequestException(
        'Não é possível excluir um tipo de exame que está sendo utilizado.',
      );
    }

    const examType = await this.examTypeModel.findByIdAndDelete(id).exec();

    if (!examType) {
      throw new NotFoundException('Tipo de exame não encontrado.');
    }

    return examType;
  }

  async examTypeAlreadyExists(name: string) {
    const examType = await this.examTypeModel.exists({
      name,
    });

    if (examType) {
      throw new BadRequestException('Tipo de exame já foi cadastrado.');
    }
  }
}
