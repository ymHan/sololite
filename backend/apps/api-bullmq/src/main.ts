import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { BullMQModule } from './modules/bullmq.module';
import { GrpcServerService } from '@libs/grpc';
import { Logger } from '@nestjs/common';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { CorsConfig } from '@libs/common/security/cors.config';

/**
 * BullMQ 서비스 애플리케이션 부트스트랩 함수
 * 
 * 기능:
 * - HTTP 서버 생성 (REST API)
 * - gRPC 서버 설정 및 시작
 * - CORS 및 글로벌 미들웨어 설정
 * - 포트 설정 및 서비스 시작
 */
async function bootstrap() {
  const logger = new Logger('BullMQService');

  try {
    // NestJS 애플리케이션 생성
    const app = await NestFactory.create(BullMQModule);
    const configService = app.get(ConfigService);

    // 보안 강화된 CORS 설정 (환경변수 기반)
    app.enableCors(CorsConfig.createStandardConfig(configService));

    // gRPC 서버 설정
    const grpcServerService = app.get(GrpcServerService);
    const grpcOptions = grpcServerService.createBullmqServerOptions();

    // gRPC 마이크로서비스 연결
    app.connectMicroservice(grpcOptions);

    // 글로벌 파이프 및 인터셉터 설정
    app.useGlobalPipes();
    app.useGlobalInterceptors(new LoggingInterceptor());
    app.useGlobalFilters(new AllExceptionsFilter());

    // 모든 마이크로서비스 시작
    await app.startAllMicroservices();

    // 환경변수에서 포트 설정
    const httpPort = configService.get('BULLMQ_HTTP_PORT', 3007);
    await app.listen(httpPort);

    const grpcPort = configService.get('BULLMQ_SERVICE_PORT', 50057);
    
    // 서비스 시작 로그 출력
    logger.log(`🚀 BullMQ Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`);
  } catch (error) {
    logger.error('❌ Failed to start BullMQ Service:', error);
    process.exit(1);
  }
}

// 애플리케이션 시작
bootstrap();
