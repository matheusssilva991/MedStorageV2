import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsStrongPassword,
  MaxLength,
} from 'class-validator';
import { STRONG_PASSWORD_OPTIONS } from '../../../common/validation/validation.helpers';

export class ChangePasswordDto {
  @IsNotEmpty({ message: 'Senha atual é obrigatória.' })
  @IsString({ message: 'Senha atual deve ser uma string.' })
  @MaxLength(128)
  @ApiProperty({ format: 'password', writeOnly: true })
  currentPassword: string;

  @IsNotEmpty({ message: 'Nova senha é obrigatória.' })
  @IsString({ message: 'Nova senha deve ser uma string.' })
  @MaxLength(128)
  @IsStrongPassword(STRONG_PASSWORD_OPTIONS, {
    message:
      'A nova senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula, número e símbolo.',
  })
  @ApiProperty({ format: 'password', minLength: 8, writeOnly: true })
  newPassword: string;
}
