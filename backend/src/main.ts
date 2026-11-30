import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './module.js';

const app = await NestFactory.create(AppModule);
app.enableCors({ origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173' });
app.setGlobalPrefix('api');
app.useGlobalPipes(new (await import('@nestjs/common')).ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
const swaggerConfig = new DocumentBuilder()
  .setTitle('Дома и комнаты API')
  .setDescription('REST API каталога жилья, авторизации и бронирований. Для защищённых маршрутов нажмите Authorize и передайте JWT access token.')
  .setVersion('1.0.0')
  .addBearerAuth()
  .build();
const document = SwaggerModule.createDocument(app, swaggerConfig);
SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'docs-json' });
await app.listen(Number(process.env.PORT ?? 3000));
console.log(`Homes API listening on http://localhost:${process.env.PORT ?? 3000}`);
