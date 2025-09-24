import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WinstonLoggerService } from '@libs/shared';
import { GrpcServerService } from '@libs/grpc';

async function bootstrap() {
  // 앱 생성
  const app = await NestFactory.create(AppModule);

  // gRPC 서버 설정 (libs/grpc 사용)
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createPartnerServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 파이프 및 인터셉터 설정
  app.useGlobalPipes();
  app.useGlobalInterceptors();

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();

  // HTTP 서버 시작 (Gateway 통합용)
  const httpPort = process.env['PARTNER_HTTP_PORT'] || 3004;
  await app.listen(httpPort);

  // Winston 로거 사용
  const logger = app.get(WinstonLoggerService);
  const grpcPort = process.env['PARTNER_SERVICE_PORT'] || 50054;

  logger.log(
    `🚀 Partner Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`,
    'Bootstrap',
  );
}

bootstrap().catch((error) => {
  console.error('Failed to start Partner Service:', error);
  process.exit(1);
});
