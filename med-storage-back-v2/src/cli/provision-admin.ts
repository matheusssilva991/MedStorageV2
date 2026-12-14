import { BadRequestException, ConflictException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AppModule } from '../app.module';
import { CreateUserDto } from '../modules/user/dto/create-user.dto';
import { UserService } from '../modules/user/user.service';

async function provisionAdmin() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const { name, email, password, institution, country, city, lattes } =
    JSON.parse(input);
  const user = plainToInstance(CreateUserDto, {
    name,
    email,
    password,
    institution,
    country,
    city,
    lattes,
  });

  const errors = await validate(user);
  if (errors.length) {
    throw new BadRequestException(
      errors
        .flatMap((error) => Object.values(error.constraints ?? {}))
        .join(' '),
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });
  try {
    await app.get(UserService).provisionFirstAdmin(user);
    process.stdout.write('Administrador inicial provisionado.\n');
  } finally {
    await app.close();
  }
}

void provisionAdmin().catch((error: unknown) => {
  const message =
    error instanceof BadRequestException || error instanceof ConflictException
      ? error.message
      : 'Falha ao provisionar o administrador.';
  process.stderr.write(message + '\n');
  process.exitCode = 1;
});
