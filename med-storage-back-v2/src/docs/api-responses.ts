import {
  ApiExtraModels,
  ApiProperty,
  ApiPropertyOptional,
  getSchemaPath,
  OmitType,
} from '@nestjs/swagger';
import { SolicitationStatus } from '../enum/solicitationStatus.enum';
import { SolicitationType } from '../enum/solicitationType.enum';
import { UserRole } from '../enum/userRole.enum';
import { CreateDatabaseDto } from '../modules/database/dto/create-database.dto';
import { CreatePublicUserDto } from '../modules/user/dto/create-public-user.dto';
import { objectIdSchema } from './api-endpoint';

class RecordTimestamps {
  @ApiPropertyOptional({ format: 'date-time' })
  createdAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  updatedAt?: string;
}

class MongoRecord extends RecordTimestamps {
  @ApiProperty(objectIdSchema)
  _id: string;
}

class PublicUserData extends OmitType(CreatePublicUserDto, [
  'password',
] as const) {}

class SessionUser extends PublicUserData {
  @ApiProperty(objectIdSchema)
  _id: string;

  @ApiProperty({ enum: UserRole, enumName: 'UserRole' })
  role: UserRole;
}

export class UserResponse extends SessionUser {
  @ApiPropertyOptional({ format: 'date-time' })
  createdAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  updatedAt?: string;
}

export class SessionResponse {
  @ApiProperty({ example: 'success' })
  message: string;

  @ApiProperty({ type: SessionUser })
  user: SessionUser;
}

export class LoginResponse {
  @ApiProperty({ example: 'success' })
  message: string;

  @ApiProperty({
    description:
      'JWT de acesso. Use no cabeçalho Authorization com o esquema Bearer.',
  })
  accessToken: string;
}

export class HealthResponse {
  @ApiProperty({ example: 'ok' })
  status: string;

  @ApiProperty({ format: 'date-time' })
  timestamp: string;
}

export class ExamTypeResponse extends MongoRecord {
  @ApiProperty()
  name: string;
}

export class ImageTypeResponse extends ExamTypeResponse {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: [String] })
  requiredData: string[];

  @ApiPropertyOptional({ type: [String] })
  optionalData?: string[];
}

export class DatabaseRequestData extends OmitType(CreateDatabaseDto, [
  'images',
  'createdAt',
  'updatedAt',
] as const) {}

export class DatabaseResponse extends DatabaseRequestData {
  @ApiProperty(objectIdSchema)
  _id: string;

  @ApiPropertyOptional({ format: 'date-time' })
  createdAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  updatedAt?: string;

  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  })
  images?: object[];
}

export class DatabaseDetailsResponse extends OmitType(DatabaseResponse, [
  'examType',
  'imageType',
] as const) {
  @ApiProperty({ type: ExamTypeResponse, nullable: true })
  examType: ExamTypeResponse | null;

  @ApiProperty({ type: ImageTypeResponse, nullable: true })
  imageType: ImageTypeResponse | null;
}

@ApiExtraModels(PublicUserData, DatabaseRequestData)
export class SolicitationResponse extends MongoRecord {
  @ApiProperty({ enum: SolicitationType, enumName: 'SolicitationType' })
  type: SolicitationType;

  @ApiProperty({ enum: SolicitationStatus, enumName: 'SolicitationStatus' })
  status: SolicitationStatus;

  @ApiProperty({
    oneOf: [
      { $ref: getSchemaPath(PublicUserData) },
      { $ref: getSchemaPath(DatabaseRequestData) },
    ],
  })
  data: PublicUserData | DatabaseRequestData;
}
