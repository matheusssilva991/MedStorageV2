import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DatabaseModule } from './modules/database/database.module';
import { ExamTypeModule } from './modules/exam-type/exam-type.module';
import { HealthModule } from './modules/health/health.module';
import { MedicalImageModule } from './modules/image/medical-image.module';
import { ImageTypeModule } from './modules/image-type/image-type.module';
import { SolicitationModule } from './modules/solicitation/solicitation.module';
import { UserModule } from './modules/user/user.module';
import { PrismaModule } from './prisma/prisma.module';

function parseBooleanEnv(value: unknown, defaultValue: boolean): boolean {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  throw new Error(`Valor booleano inválido: ${String(value)}`);
}

function parsePositiveIntEnv(
  value: unknown,
  defaultValue: number,
  name: string,
): number {
  const num = Number(value ?? defaultValue);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new Error(`${name} precisa ser um inteiro positivo.`);
  }
  return num;
}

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

        if (
          typeof env.DATABASE_URL !== 'string' ||
          !/^postgres(ql)?:\/\//.test(env.DATABASE_URL)
        ) {
          throw new Error(
            'Configure DATABASE_URL com uma URI PostgreSQL válida.',
          );
        }

        const accessExpiration = parsePositiveIntEnv(
          env.ACCESS_TOKEN_EXPIRATION,
          900,
          'ACCESS_TOKEN_EXPIRATION',
        );
        const refreshDays = parsePositiveIntEnv(
          env.REFRESH_TOKEN_EXPIRATION_DAYS,
          7,
          'REFRESH_TOKEN_EXPIRATION_DAYS',
        );
        const maxUploadSizeMb = parsePositiveIntEnv(
          env.MAX_UPLOAD_SIZE_MB,
          15,
          'MAX_UPLOAD_SIZE_MB',
        );
        const authThrottleLimit = parsePositiveIntEnv(
          env.AUTH_THROTTLE_LIMIT,
          10,
          'AUTH_THROTTLE_LIMIT',
        );

        const cookieSecure = parseBooleanEnv(env.COOKIE_SECURE, false);
        const enableSwagger = parseBooleanEnv(
          env.ENABLE_SWAGGER,
          env.NODE_ENV !== 'production',
        );

        const corsOrigins = String(
          env.CORS_ORIGINS ?? 'http://localhost:5173',
        )
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean);

        const uploadDir = String(env.UPLOAD_DIR ?? './uploads').trim();

        return {
          ...env,
          SECRET_KEY: secret,
          ACCESS_TOKEN_EXPIRATION: accessExpiration,
          REFRESH_TOKEN_EXPIRATION_DAYS: refreshDays,
          COOKIE_SECURE: cookieSecure,
          ENABLE_SWAGGER: enableSwagger,
          CORS_ORIGINS: corsOrigins,
          UPLOAD_DIR: uploadDir,
          MAX_UPLOAD_SIZE_MB: maxUploadSizeMb,
          AUTH_THROTTLE_LIMIT: authThrottleLimit,
        };
      },
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: () => [
        {
          name: 'default',
          ttl: 60_000,
          limit: 120,
        },
      ],
    }),
    PrismaModule,
    AuditModule,
    HealthModule,
    UserModule,
    AuthModule,
    ExamTypeModule,
    ImageTypeModule,
    MedicalImageModule,
    DatabaseModule,
    SolicitationModule,
    DashboardModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
