import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  ClientSession,
  Connection,
  Model,
  QueryFilter,
  Types,
  mongo,
} from 'mongoose';
import { SolicitationType } from '../../enum/solicitationType.enum';
import { listOptions, literalSearch } from '../../list-query';
import { ExamType } from '../exam-type/schema/exam-type.entity';
import { ImageType } from '../image-type/schema/image-type.entity';
import { approveSolicitation } from '../solicitation/approve-solicitation';
import { Solicitation } from '../solicitation/schema/solicitation.schema';
import { CreateDatabaseBySolicitationDto } from './dto/create-database-by-solicitation.dto';
import { CreateDatabaseDto } from './dto/create-database.dto';
import { DatabaseFilterDto } from './dto/database-filter.dto';
import { UpdateDatabaseDto } from './dto/update-database.dto';
import { matchDatabaseReferences } from './database-references';
import { Database } from './schema/database.entity';

@Injectable()
export class DatabaseService {
  constructor(
    @InjectModel('database') private readonly databaseModel: Model<Database>,
    @InjectModel('solicitation')
    private readonly solicitationModel: Model<Solicitation>,
    @InjectModel('examType') private readonly examTypeModel: Model<ExamType>,
    @InjectModel('imageType') private readonly imageTypeModel: Model<ImageType>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async create(data: CreateDatabaseDto, session?: ClientSession) {
    await this.databaseAlreadyExists(data.name, session);
    await this.validateTypes(data, session);

    try {
      return await new this.databaseModel(data).save({ session });
    } catch (error) {
      this.handleSaveError(error);
    }
  }

  createBySolicitation({ solicitationId }: CreateDatabaseBySolicitationDto) {
    return approveSolicitation(
      this.connection,
      this.solicitationModel,
      solicitationId,
      SolicitationType.NewDatabase,
      async (
        { name, description, examType, imageType, imageQuality, url, path },
        session,
      ) => {
        const data = plainToInstance(CreateDatabaseDto, {
          name,
          description,
          examType,
          imageType,
          imageQuality,
          url,
          path,
        });
        if ((await validate(data)).length) {
          throw new BadRequestException(
            'Dados da solicitação de banco de imagens inválidos.',
          );
        }
        return this.create(data, session);
      },
    );
  }

  findAll() {
    return this.databaseModel
      .find()
      .populate('examType')
      .populate('imageType')
      .sort({ createdAt: 1, _id: 1 })
      .exec();
  }

  async findAllWithFilter(query: DatabaseFilterDto) {
    const filter: QueryFilter<Database> = {};
    if (query.name) filter.name = literalSearch(query.name);
    if (query.description)
      filter.description = literalSearch(query.description);
    if (query.imageQuality?.length)
      filter.imageQuality = { $in: query.imageQuality };
    const references: QueryFilter<Database>[] = [];
    if (query.examType) {
      const ids = await this.examTypeModel.distinct('_id', {
        name: literalSearch(query.examType),
      });
      references.push(matchDatabaseReferences('examType', ids));
    }
    if (query.imageType) {
      const ids = await this.imageTypeModel.distinct('_id', {
        name: literalSearch(query.imageType),
      });
      references.push(matchDatabaseReferences('imageType', ids));
    }

    if (references.length) filter.$and = references;

    return this.databaseModel
      .find(
        filter,
        null,
        listOptions(query, 'createdAt', [
          'name',
          'description',
          'createdAt',
          'updatedAt',
        ]),
      )
      .populate('examType')
      .populate('imageType')
      .exec();
  }

  async findOne(id: Types.ObjectId) {
    const database = await this.databaseModel
      .findById(id)
      .populate('examType')
      .populate('imageType')
      .exec();
    if (!database)
      throw new NotFoundException('Banco de imagens não encontrado.');
    return database;
  }

  async update(id: Types.ObjectId, data: UpdateDatabaseDto) {
    const database = await this.findOne(id);
    if (data.name !== undefined && data.name !== database.name) {
      await this.databaseAlreadyExists(data.name);
    }
    await this.validateTypes(data);
    try {
      const updated = await this.databaseModel
        .findByIdAndUpdate(
          id,
          { $set: data },
          { returnDocument: 'after', runValidators: true },
        )
        .exec();
      if (!updated)
        throw new NotFoundException('Banco de imagens não encontrado.');
      return updated;
    } catch (error) {
      this.handleSaveError(error);
    }
  }

  async remove(id: Types.ObjectId) {
    const database = await this.databaseModel.findByIdAndDelete(id).exec();
    if (!database)
      throw new NotFoundException('Banco de imagens não encontrado.');
    return database;
  }

  async validateTypes(data: UpdateDatabaseDto, session?: ClientSession) {
    if (
      data.examType !== undefined &&
      !(await this.examTypeModel
        .exists({ _id: data.examType })
        .session(session ?? null))
    ) {
      throw new NotFoundException('Tipo de exame não encontrado.');
    }
    if (
      data.imageType !== undefined &&
      !(await this.imageTypeModel
        .exists({ _id: data.imageType })
        .session(session ?? null))
    ) {
      throw new NotFoundException('Tipo de imagem não encontrado.');
    }
  }

  async databaseAlreadyExists(name: string, session?: ClientSession) {
    if (await this.databaseModel.exists({ name }).session(session ?? null)) {
      throw new BadRequestException(
        'Já existe banco de imagens cadastrado com esse nome.',
      );
    }
  }

  private handleSaveError(error: unknown): never {
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      throw new BadRequestException(
        'Já existe banco de imagens cadastrado com esse nome.',
      );
    }
    throw error;
  }
}
