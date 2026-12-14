import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { UserModule } from '../user/user.module';
import { SolicitationController } from './solicitation.controller';
import { SolicitationService } from './solicitation.service';

@Module({
  imports: [UserModule, DatabaseModule],
  controllers: [SolicitationController],
  providers: [SolicitationService],
})
export class SolicitationModule {}
