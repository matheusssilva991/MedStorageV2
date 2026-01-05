import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './modules/user/user.module';
import { SolicitationModule } from './modules/solicitation/solicitation.module';
import { ConfigModule } from '@nestjs/config';
import { ExamTypeModule } from './modules/exam-type/exam-type.module';
import { ImageTypeModule } from './modules/image-type/image-type.module';
import { DatabaseModule } from './modules/database/database.module';
import { AuthModule } from './modules/auth/auth.module';

/**
 * Módulo raiz da aplicação MedStorage
 *
 * Responsável por configurar e integrar todos os módulos do sistema:
 * - Configuração de variáveis de ambiente
 * - Conexão com banco de dados MongoDB
 * - Módulos de funcionalidades (Usuários, Solicitações, Tipos de Exame, etc.)
 * - Sistema de autenticação JWT
 */
@Module({
  imports: [
    // Configuração global de variáveis de ambiente
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    // Conexão com MongoDB usando a URL definida no .env
    MongooseModule.forRoot(process.env.MONGO_URL),
    // Módulos de funcionalidades do sistema
    UserModule,
    SolicitationModule,
    ExamTypeModule,
    ImageTypeModule,
    DatabaseModule,
    AuthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
