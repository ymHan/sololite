import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { GrpcServerService } from '@libs/grpc';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // gRPC 서버 설정
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createMediaRouterServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 설정
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // CORS 설정
  app.enableCors({
    origin: configService.get('CORS_ORIGIN', '*'),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  });

  // Swagger는 Gateway에서 통합 관리

  // 글로벌 프리픽스 설정
  const globalPrefix = 'api/media-router';
  app.setGlobalPrefix(globalPrefix);

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();

  // 포트 설정
  const port = configService.get('MEDIA_ROUTER_HTTP_PORT', 3003);
  const grpcPort = configService.get('MEDIA_ROUTER_GRPC_PORT', 50053);
  await app.listen(port);

  Logger.log(`🚀 Media Router service is running on gRPC port ${grpcPort} and HTTP port ${port}`);
  Logger.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
}

bootstrap().catch((error) => {
  console.error('Failed to start Media Router Service:', error);
  process.exit(1);
});
