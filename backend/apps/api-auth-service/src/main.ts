import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3005;
  const serviceName = configService.get<string>('SERVICE_NAME') || 'api-auth-service';
  const environment = configService.get<string>('NODE_ENV') || 'development';
  const logLevel = configService.get<string>('LOG_LEVEL') || 'info';

  // Swagger 설정
  const config = new DocumentBuilder()
    .setTitle('Auth Service API')
    .setDescription('인증 서비스 API 문서')
    .setVersion('1.0')
    .addTag('auth', '인증 관련 API')
    .addTag('users', '사용자 관리 API')
    .addTag('health', '헬스 체크 API')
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
