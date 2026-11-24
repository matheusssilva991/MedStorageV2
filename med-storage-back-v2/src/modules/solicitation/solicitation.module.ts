import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseModule } from '../database/database.module';
import { UserModule } from '../user/user.module';
import { SolicitationSchema } from './schema/solicitation.schema';
import { SolicitationController } from './solicitation.controller';
import { SolicitationService } from './solicitation.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'solicitation', schema: SolicitationSchema },
    ]),
    UserModule,
    DatabaseModule,
  ],
  providers: [SolicitationService],
  controllers: [SolicitationController],
  exports: [SolicitationService],
})
export class SolicitationModule {}
