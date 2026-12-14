import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('MedStorage V2')
    .setDescription(
      'API para usuários, solicitações, bancos de imagens médicas, tipos de exame, tipos de imagem, uploads e auditoria. Autentique em POST /api/auth/login e informe o accessToken no botão Authorize.',
    )
    .setVersion('2.1')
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
