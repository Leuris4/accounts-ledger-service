import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';
import { createValidationPipe } from './common/pipes/validation.pipe';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.useGlobalPipes(createValidationPipe());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Accounts & Ledger Service')
    .setDescription(
      'REST infrastructure endpoints. Banking operations are available through GraphQL at /graphql.',
    )
    .setVersion('1.0')
    .build();

  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, swaggerConfig));

  const port = Number(config.getOrThrow<string>('PORT'));

  app.enableShutdownHooks();

  await app.listen(port, '0.0.0.0');
}

void bootstrap();
