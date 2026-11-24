import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Model, QueryFilter, Types } from 'mongoose';
import { SolicitationStatus } from '../../enum/solicitationStatus.enum';
import { SolicitationType } from '../../enum/solicitationType.enum';
import { listOptions, literalSearch } from '../../list-query';
import { DatabaseService } from '../database/database.service';
import { CreateDatabaseDto } from '../database/dto/create-database.dto';
import { CreatePublicUserDto } from '../user/dto/create-public-user.dto';
import { UserService } from '../user/user.service';
import { CreateSolicitationDto } from './dto/create-solicitation.dto';
import { SolicitationFilterDto } from './dto/solicitation-filter.dto';
import { UpdateSolicitationDto } from './dto/update-solicitation.dto';
import {
  Solicitation,
  SolicitationDocument,
} from './schema/solicitation.schema';

@Injectable()
export class SolicitationService {
  constructor(
    @InjectModel('solicitation')
    private readonly solicitationModel: Model<Solicitation>,
    private readonly userService: UserService,
    private readonly databaseService: DatabaseService,
  ) {}

  async create({ type, data }: CreateSolicitationDto) {
    if (type === SolicitationType.NewUser) {
      const user = await this.validateData(CreatePublicUserDto, data);
      await this.userService.emailAlreadyExists(user.email);
      await this.assertNoPendingRequest(type, { 'data.email': user.email });
      data = { ...user, password: await bcrypt.hash(user.password, 10) };
    } else {
      const database = await this.validateData(CreateDatabaseDto, data);
      await this.databaseService.databaseAlreadyExists(database.name);
      await this.assertNoPendingRequest(type, { 'data.name': database.name });
      await this.databaseService.validateTypes(database);
      data = { ...database };
    }

    const solicitation = await new this.solicitationModel({
      type,
      data,
      status: SolicitationStatus.Pending,
    }).save();
    return this.publicSolicitation(solicitation);
  }

  async findAll() {
    const solicitations = await this.solicitationModel
      .find()
      .sort({ createdAt: -1, _id: 1 })
      .exec();
    return solicitations.map((solicitation) =>
      this.publicSolicitation(solicitation),
    );
  }

  async findAllWithFilter(query: SolicitationFilterDto) {
    const filter: QueryFilter<Solicitation> = {};
    if (query.name) filter['data.name'] = literalSearch(query.name);
    if (query.type) filter.type = query.type;
    if (query.status) filter.status = query.status;

    const solicitations = await this.solicitationModel
      .find(
        filter,
        null,
        listOptions(query, '-createdAt', [
          'type',
          'status',
          'data.name',
          'createdAt',
          'updatedAt',
        ]),
      )
      .exec();
    return solicitations.map((solicitation) =>
      this.publicSolicitation(solicitation),
    );
  }

  async findOne(id: Types.ObjectId) {
    const solicitation = await this.solicitationModel.findById(id).exec();
    if (!solicitation)
      throw new NotFoundException('Solicitação não encontrada.');
    return this.publicSolicitation(solicitation);
  }

  async update(id: Types.ObjectId, { status }: UpdateSolicitationDto) {
    const solicitation = await this.solicitationModel
      .findOneAndUpdate(
        { _id: id, status: SolicitationStatus.Pending },
        { $set: { status } },
        { returnDocument: 'after', runValidators: true },
      )
      .exec();

    if (!solicitation) {
      await this.findOne(id);
      throw new BadRequestException('Solicitação já atendida.');
    }
    return [this.publicSolicitation(solicitation)];
  }

  async remove(id: Types.ObjectId) {
    const solicitation = await this.solicitationModel
      .findByIdAndDelete(id)
      .exec();
    if (!solicitation)
      throw new NotFoundException('Solicitação não encontrada.');
    return [this.publicSolicitation(solicitation)];
  }

  private async assertNoPendingRequest(
    type: SolicitationType,
    filter: QueryFilter<Solicitation>,
  ) {
    if (
      await this.solicitationModel.exists({
        ...filter,
        type,
        status: SolicitationStatus.Pending,
      })
    ) {
      throw new BadRequestException(
        'Já existe uma solicitação pendente para este cadastro.',
      );
    }
  }

  private async validateData<T extends object>(
    dto: ClassConstructor<T>,
    data: Record<string, unknown>,
  ) {
    const instance = plainToInstance(dto, data);
    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (errors.length) {
      throw new BadRequestException(
        errors.flatMap((error) => Object.values(error.constraints ?? {})),
      );
    }
    return instance;
  }

  private publicSolicitation(solicitation: SolicitationDocument) {
    const result = solicitation.toObject();
    delete result.data.password;
    return result;
  }
}
