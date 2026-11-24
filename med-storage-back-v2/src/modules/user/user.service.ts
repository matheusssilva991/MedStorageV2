import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import {
  ClientSession,
  Connection,
  QueryFilter,
  Model,
  Types,
  mongo,
} from 'mongoose';
import { listOptions, literalSearch } from '../../list-query';
import { SolicitationType } from '../../enum/solicitationType.enum';
import { UserRole } from '../../enum/userRole.enum';
import { approveSolicitation } from '../solicitation/approve-solicitation';
import { Solicitation } from '../solicitation/schema/solicitation.schema';
import { CreateUserBySolicitationDto } from './dto/create-user-by-solicitation.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';
import { User } from './schema/user.schema';

@Injectable()
export class UserService {
  constructor(
    @InjectModel('user') private readonly userModel: Model<User>,
    @InjectModel('solicitation')
    private readonly solicitationModel: Model<Solicitation>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async create(data: CreateUserDto) {
    await this.emailAlreadyExists(data.email);
    return this.save({
      ...data,
      password: await bcrypt.hash(data.password, 10),
    });
  }

  async provisionFirstAdmin(data: CreateUserDto) {
    if (await this.userModel.exists({ role: UserRole.Admin })) {
      throw new BadRequestException(
        'Já existe um administrador. Use a gestão de usuários.',
      );
    }
    await this.emailAlreadyExists(data.email);

    // Concurrent bootstrap commands share the same unique ID.
    const adminId = new Types.ObjectId('000000000000000000000001');
    return this.save({
      ...data,
      _id: adminId,
      role: UserRole.Admin,
      password: await bcrypt.hash(data.password, 10),
    });
  }

  async createBySolicitation({ solicitationId }: CreateUserBySolicitationDto) {
    return approveSolicitation(
      this.connection,
      this.solicitationModel,
      solicitationId,
      SolicitationType.NewUser,
      async (data, session) => {
        const { name, email, password, institution, country, city, lattes } =
          data;
        if (typeof email !== 'string' || typeof password !== 'string') {
          throw new BadRequestException(
            'Dados da solicitação de usuário inválidos.',
          );
        }
        await this.emailAlreadyExists(email, session);
        return this.save(
          {
            name,
            email,
            password,
            institution,
            country,
            city,
            lattes,
            role: UserRole.User,
          },
          session,
        );
      },
    );
  }

  private async save(data: Record<string, unknown>, session?: ClientSession) {
    try {
      return (await new this.userModel(data).save({ session })).toJSON();
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        throw new BadRequestException('Email já cadastrado.');
      }
      throw error;
    }
  }

  findAll() {
    return this.userModel.find().exec();
  }

  findAllWithFilter(query: UserFilterDto) {
    const filter: QueryFilter<User> = {};
    for (const key of ['name', 'institution', 'country', 'city'] as const) {
      if (query[key]) filter[key] = literalSearch(query[key]);
    }
    if (query.role) filter.role = query.role;
    return this.userModel
      .find(
        filter,
        null,
        listOptions(query, 'name', [
          'name',
          'email',
          'institution',
          'country',
          'city',
          'role',
          'createdAt',
          'updatedAt',
        ]),
      )
      .exec();
  }

  async findOne(id: Types.ObjectId) {
    const user = await this.userModel.findById(id).exec();
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    return user;
  }

  findCredentials(email: string) {
    return this.userModel.findOne({ email }).select('+password').exec();
  }

  findSessionUser(id: string) {
    return this.userModel
      .findById(id)
      .select('_id name email role institution country city lattes')
      .exec();
  }

  async update(id: Types.ObjectId, data: UpdateUserDto) {
    const user = await this.findOne(id);
    if (data.email !== undefined && user.email !== data.email) {
      await this.emailAlreadyExists(data.email);
    }
    const changes = { ...data };
    if (data.password !== undefined)
      changes.password = await bcrypt.hash(data.password, 10);

    try {
      const updated = await this.userModel
        .findByIdAndUpdate(
          id,
          { $set: changes },
          { returnDocument: 'after', runValidators: true },
        )
        .exec();
      if (!updated) throw new NotFoundException('Usuário não encontrado.');
      return updated;
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        throw new BadRequestException('Email já cadastrado.');
      }
      throw error;
    }
  }

  async remove(id: Types.ObjectId) {
    const user = await this.userModel.findByIdAndDelete(id).exec();
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    return user;
  }

  async emailAlreadyExists(email: string, session?: ClientSession) {
    if (await this.userModel.exists({ email }).session(session ?? null)) {
      throw new BadRequestException('Email já cadastrado.');
    }
  }
}
