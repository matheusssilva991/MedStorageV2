import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('MedStorage V2')
    .setDescription(
      'API para usuários, solicitações e catálogos de bancos de imagens. Para autenticar, obtenha o accessToken em POST /api/login e informe o token em Authorize.',
    )
    .setVersion('2')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    .build();

  SwaggerModule.setup(
    'api/docs',
    app,
    () => SwaggerModule.createDocument(app, config),
    {
      jsonDocumentUrl: 'api/docs-json',
      raw: ['json'],
      swaggerOptions: { showExtensions: true },
    },
  );
}
