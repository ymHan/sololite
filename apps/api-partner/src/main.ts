import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import * as express from 'express';
import { AppModule } from './app.module';
import { WinstonLoggerService, AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { GrpcServerService } from '@libs/grpc';

async function bootstrap() {
  // 앱 생성
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Body parser 설정 (JSON) - limit 증가
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // gRPC 서버 설정 (libs/grpc 사용)
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createPartnerServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 파이프, 인터셉터, 필터 설정
  app.useGlobalPipes();
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();

  // HTTP 서버 시작 (Gateway 통합용)
  const httpPort = configService.get('PARTNER_HTTP_PORT', 3006);
  await app.listen(httpPort);

  // Winston 로거 사용
  const logger = app.get(WinstonLoggerService);
  const grpcPort = configService.get('PARTNER_SERVICE_PORT', 50056);

  logger.log(
    `🚀 Partner Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`,
    'Bootstrap',
  );
}

bootstrap().catch((error) => {
  console.error('Failed to start Partner Service:', error);
  process.exit(1);
});
