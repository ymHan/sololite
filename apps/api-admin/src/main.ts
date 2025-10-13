import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { WinstonLoggerService, AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { GrpcServerService } from '@libs/grpc';

async function bootstrap() {
  // 앱 생성
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // gRPC 서버 설정 (libs/grpc 사용)
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createAdminServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 파이프, 인터셉터, 필터 설정
  app.useGlobalPipes();
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();

  // HTTP 서버 시작
  const httpPort = configService.get('ADMIN_HTTP_PORT', 3001);
  await app.listen(httpPort);

  // Winston 로거 사용
  const logger = app.get(WinstonLoggerService);
  const grpcPort = configService.get('ADMIN_SERVICE_PORT', 50051);

  logger.log(
    `🚀 Admin Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`,
    'Bootstrap',
  );
}

bootstrap().catch((error) => {
  console.error('Failed to start Admin Service:', error);
  process.exit(1);
});
