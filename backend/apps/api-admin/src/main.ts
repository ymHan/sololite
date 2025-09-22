import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WinstonLoggerService } from '@libs/shared';
import { GrpcServerService } from '@libs/grpc';

async function bootstrap() {
  // 앱 생성
  const app = await NestFactory.create(AppModule);

  // gRPC 서버 설정 (libs/grpc 사용)
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createAdminServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 파이프 및 인터셉터 설정
  app.useGlobalPipes();
  app.useGlobalInterceptors();

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();
  
  // Winston 로거 사용
  const logger = app.get(WinstonLoggerService);
  const grpcPort = process.env['ADMIN_SERVICE_PORT'] || 50052;
  
  logger.log(`🚀 Admin Service is running on gRPC port ${grpcPort}`, 'Bootstrap');
}

bootstrap().catch((error) => {
  console.error('Failed to start Admin Service:', error);
  process.exit(1);
});
