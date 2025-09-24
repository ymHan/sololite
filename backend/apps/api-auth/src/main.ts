import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WinstonLoggerService } from '@libs/shared';
import { GrpcServerService } from '@libs/grpc';

async function bootstrap() {
  // 앱 생성
  const app = await NestFactory.create(AppModule);

  // gRPC 서버 설정 (libs/grpc 사용)
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createAuthServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 파이프 및 인터셉터 설정
  app.useGlobalPipes();
  app.useGlobalInterceptors();

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();
  await app.listen(process.env.HTTP_PORT || 3001);

  // Winston 로거 사용
  const logger = app.get(WinstonLoggerService);
  const grpcPort = process.env.AUTH_SERVICE_PORT || 50051;
  const httpPort = process.env.HTTP_PORT || 3001;

  logger.log(
    `🚀 Auth Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`,
    'Bootstrap',
  );
}

bootstrap().catch((error) => {
  console.error('Failed to start Auth Service:', error);
  process.exit(1);
});
