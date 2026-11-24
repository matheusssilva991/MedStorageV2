import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateImageTypeDto } from './dto/create-image-type.dto';
import { UpdateImageTypeDto } from './dto/update-image-type.dto';
import { ImageType } from './schema/image-type.entity';
import { ImageTypeFilterDto } from './dto/image-type-filter.dto';
import { matchDatabaseReferences } from '../database/database-references';
import { Database } from '../database/schema/database.entity';
import { listOptions, literalSearch } from '../../list-query';

@Injectable()
export class ImageTypeService {
  constructor(
    @InjectModel('imageType') private imageTypeModel: Model<ImageType>,
    @InjectModel('database') private readonly databaseModel: Model<Database>,
  ) {}

  async create(createImageTypeDto: CreateImageTypeDto) {
    // verifica se o tipo de imagem já existe
    await this.imageTypeAlreadyExists(createImageTypeDto.name);

    const imageType = new this.imageTypeModel(createImageTypeDto);
    return await imageType.save();
  }

  async findAll() {
    return await this.imageTypeModel.find().exec();
  }

  async findAllWithFilter(query: ImageTypeFilterDto) {
    const filter = query.name ? { name: literalSearch(query.name) } : {};
    return this.imageTypeModel
      .find(
        filter,
        null,
        listOptions(query, 'name', ['name', 'createdAt', 'updatedAt']),
      )
      .exec();
  }

  async findOne(id: Types.ObjectId) {
    // verifica se o tipo de image existe
    const imageType = await this.imageTypeModel.findById(id).exec();

    if (!imageType) {
      throw new NotFoundException('Tipo de imagem não encontrado.');
    }

    return imageType;
  }

  async update(id: Types.ObjectId, updateImageTypeDto: UpdateImageTypeDto) {
    const imageType = await this.findOne(id);

    // verifica se o nome do tipo de imagem já existe
    if (
      updateImageTypeDto.name !== undefined &&
      imageType.name !== updateImageTypeDto.name
    ) {
      await this.imageTypeAlreadyExists(updateImageTypeDto.name);
    }

    return await this.imageTypeModel
      .findByIdAndUpdate(
        id,
        { $set: updateImageTypeDto },
        { returnDocument: 'after', runValidators: true },
      )
      .exec();
  }

  async remove(id: Types.ObjectId) {
    if (
      await this.databaseModel.exists(
        matchDatabaseReferences('imageType', [id]),
      )
    ) {
      throw new BadRequestException(
        'Não é possível excluir este tipo de imagem, pois ele está associado a um ou mais exames.',
      );
    }

    const imageType = await this.imageTypeModel.findByIdAndDelete(id).exec();

    if (!imageType) {
      throw new NotFoundException('Tipo de imagem não encontrado.');
    }

    return imageType;
  }

  async imageTypeAlreadyExists(name: string) {
    const imageType = await this.imageTypeModel.exists({
      name,
    });

    if (imageType) {
      throw new BadRequestException('Tipo de imagem já foi cadastrado.');
    }
  }
}
