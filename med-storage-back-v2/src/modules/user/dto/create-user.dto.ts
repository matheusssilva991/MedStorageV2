import {
  ApiHideProperty,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import {
  IsEmail,
  IsEmpty,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
} from 'class-validator';
import { UserRole } from '../../../enum/userRole.enum';

export class CreateUserDto {
  @IsString({ message: 'Nome deve ser uma string.' })
  @IsNotEmpty({ message: 'Nome é obrigatório.' })
  @ApiProperty()
  name: string;

  @IsEmail({}, { message: 'E-mail inválido.' })
  @IsNotEmpty({ message: 'E-mail é obrigatório.' })
  @ApiProperty({ format: 'email' })
  email: string;

  @IsString({ message: 'Senha deve ser uma string.' })
  @IsNotEmpty({ message: 'Senha é obrigatória.' })
  @IsStrongPassword(
    {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
    },
    { message: 'Senha é fraca.' },
  )
  @ApiProperty({
    format: 'password',
    minLength: 8,
    writeOnly: true,
    description: 'Inclua letras maiúsculas e minúsculas, número e símbolo.',
  })
  password: string;

  @IsString({ message: 'Instituição deve ser uma string.' })
  @IsNotEmpty({ message: 'Instituição é obrigatória.' })
  @ApiProperty()
  institution: string;

  @IsString({ message: 'País deve ser uma string.' })
  @IsNotEmpty({ message: 'País é obrigatório.' })
  @ApiProperty()
  country: string;

  @IsString({ message: 'Cidade deve ser uma string.' })
  @IsOptional({ message: 'Cidade é opcional.' })
  @ApiPropertyOptional()
  city: string;

  @IsString({ message: 'Lattes deve ser uma string.' })
  @IsOptional({ message: 'Link do lattes é opcional.' })
  @ApiPropertyOptional()
  lattes: string;

  @IsEnum(UserRole, { message: 'Cargo do usuário é inválido.' })
  @IsOptional({ message: 'Cargo do usuário é opcional.' })
  @ApiPropertyOptional({
    enum: UserRole,
    enumName: 'UserRole',
    default: UserRole.User,
  })
  role: UserRole;

  @IsEmpty({ message: 'Data de criação é gerada automaticamente.' })
  @ApiHideProperty()
  createdAt: Date;

  @IsEmpty({ message: 'Data de atualização é gerada automaticamente.' })
  @ApiHideProperty()
  updatedAt: Date;
}
