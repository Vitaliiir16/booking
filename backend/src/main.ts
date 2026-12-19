import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { AVATAR_MAX_BYTES, AVATAR_MIME_TYPES } from './users/avatar.js';
import { readEnvironment } from './config/environment.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.setGlobalPrefix('api');
app.set('trust proxy', 1);
app.enableShutdownHooks();
app.enableCsrfProtection();
app.useBodyParser('raw', {
  type: [...AVATAR_MIME_TYPES],
  limit: AVATAR_MAX_BYTES,
});
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);

const swaggerConfig = new DocumentBuilder()
  .setTitle('Booking API')
  .setDescription('Online booking service for a network of sports centres')
  .setVersion('1.0')
  .build();
SwaggerModule.setup(
  'api/docs',
  app,
  () => {
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    document.paths['/api/docs-json'] = {
      get: {
        summary: 'This OpenAPI document',
        responses: { '200': { description: 'The document' } },
      },
    };
    return document;
  },
  { jsonDocumentUrl: 'api/docs-json' },
);

await app.listen(readEnvironment(process.env).port, '0.0.0.0');
