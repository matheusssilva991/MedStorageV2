import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './modules/auth/auth.module';
import { DatabaseModule } from './modules/database/database.module';
import { ExamTypeModule } from './modules/exam-type/exam-type.module';
import { ImageTypeModule } from './modules/image-type/image-type.module';
import { SolicitationModule } from './modules/solicitation/solicitation.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (env: Record<string, unknown>) => {
        const secret = String(env.SECRET_KEY ?? '').trim();
        if (secret.length < 32 || /^sua_chave_secreta/i.test(secret)) {
          throw new Error(
            'Configure SECRET_KEY com pelo menos 32 caracteres e um valor exclusivo.',
          );
        }
        const expiration = Number(env.ACCESS_TOKEN_EXPIRATION ?? 3600);
        if (!Number.isSafeInteger(expiration) || expiration <= 0) {
          throw new Error(
            'ACCESS_TOKEN_EXPIRATION precisa ser um inteiro positivo em segundos.',
          );
        }
        if (
          typeof env.MONGO_URL !== 'string' ||
          !/^mongodb(\+srv)?:\/\//.test(env.MONGO_URL)
        ) {
          throw new Error('Configure MONGO_URL com uma URI MongoDB válida.');
        }
        return {
          ...env,
          SECRET_KEY: secret,
          ACCESS_TOKEN_EXPIRATION: expiration,
        };
      },
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGO_URL'),
        serverSelectionTimeoutMS: 5_000,
      }),
    }),
    UserModule,
    SolicitationModule,
    ExamTypeModule,
    ImageTypeModule,
    DatabaseModule,
    AuthModule,
  ],
})
export class AppModule {}
