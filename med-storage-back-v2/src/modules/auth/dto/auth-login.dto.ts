import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { NormalizeEmail } from '../../../common/validation/validation.helpers';

export class AuthLoginDto {
  @NormalizeEmail()
  @IsNotEmpty({ message: 'E-mail é obrigatório.' })
  @IsEmail({}, { message: 'E-mail inválido.' })
  @MaxLength(255)
  @ApiProperty({ format: 'email', example: 'pesquisador@example.test' })
  email: string;

  @IsNotEmpty({ message: 'Senha é obrigatória.' })
  @IsString({ message: 'Senha deve ser uma string.' })
  @MaxLength(128)
  @ApiProperty({ format: 'password', writeOnly: true })
  password: string;
}
