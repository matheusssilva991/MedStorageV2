import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

/**
 * Função principal de inicialização da aplicação
 * Responsável por configurar e iniciar o servidor NestJS
 */
async function bootstrap() {
  // Cria a instância da aplicação NestJS
  const app = await NestFactory.create(AppModule);

  // Habilita CORS para permitir requisições de diferentes origens
  app.enableCors();

  // Configura validação global de DTOs usando class-validator
  app.useGlobalPipes(new ValidationPipe());

  // Inicia o servidor na porta definida no ambiente ou 3000 como padrão
  await app.listen(process.env.PORT || 3000);
}

bootstrap();
