/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3006;
  const serviceName = configService.get<string>('SERVICE_NAME') || 'api-basic-service';
  const environment = configService.get<string>('NODE_ENV') || 'development';
  const logLevel = configService.get<string>('LOG_LEVEL') || 'info';

  // Swagger 설정
  const config = new DocumentBuilder()
    .setTitle('Basic Service API')
    .setDescription('기본 서비스 API 문서')
    .setVersion('1.0')
    .addTag('jobs', '작업 관리 API')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  Logger.log(`Starting ${serviceName} in ${environment} mode`, 'Bootstrap');
  Logger.log(`Log level: ${logLevel}`, 'Bootstrap');

  await app.listen(port);

  Logger.log(`🚀 ${serviceName} is running on: http://localhost:${port}`, 'Bootstrap');
  Logger.log(`Environment: ${environment}`, 'Bootstrap');
  Logger.log(`Port: ${port}`, 'Bootstrap');
  Logger.log(`📚 Swagger API Docs: http://localhost:${port}/api-docs`, 'Bootstrap');
}
bootstrap();
