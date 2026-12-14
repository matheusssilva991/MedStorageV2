import { OmitType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';

export class CreatePublicUserDto extends OmitType(CreateUserDto, [
  'role',
] as const) {}
