import { IsEnum, IsObject } from 'class-validator';
import { SolicitationType } from '../../../enum/solicitationType.enum';

export class CreateSolicitationDto {
  @IsEnum(SolicitationType, { message: 'Tipo de solicitação é inválido.' })
  type: SolicitationType;

  @IsObject({ message: 'Dados da solicitação devem ser um objeto.' })
  data: Record<string, unknown>;
}
