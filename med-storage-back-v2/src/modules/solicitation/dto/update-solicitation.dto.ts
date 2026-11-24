import { ApiProperty } from '@nestjs/swagger';
import { Equals } from 'class-validator';
import { SolicitationStatus } from '../../../enum/solicitationStatus.enum';

export class UpdateSolicitationDto {
  @Equals(SolicitationStatus.Rejected, {
    message: 'Somente a rejeição pode ser feita por esta rota.',
  })
  @ApiProperty({ enum: [SolicitationStatus.Rejected] })
  status: SolicitationStatus.Rejected;
}
