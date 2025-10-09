import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app/app.module';
import { WinstonLoggerService, AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { CorsConfig } from '@libs/common/security/cors.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Global validation pipe, interceptor, filter
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // 보안 강화된 CORS 설정 (환경변수 기반)
  app.enableCors(CorsConfig.createStandardConfig(configService));

  // Swagger는 Gateway에서 통합 관리

  const port = configService.get('FILE_UPLOAD_HTTP_PORT', 3004);
  await app.listen(port);
  
  console.log(`🚀 File Upload Service is running on gRPC port 50054 and HTTP port ${port}`);
  console.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
}

bootstrap();
