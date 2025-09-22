import { NestFactory } from '@nestjs/core';
import { BullMQModule } from './modules/bullmq.module';
import { GrpcServerService } from '@libs/grpc';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('BullMQService');
  
  try {
    // HTTP 서버 생성
    const app = await NestFactory.create(BullMQModule);
    
    // CORS 설정
    app.enableCors({
      origin: true,
      credentials: true,
    });

    // gRPC 서버 설정
    const grpcServerService = app.get(GrpcServerService);
    const grpcOptions = grpcServerService.createBullmqServerOptions();
    
    // gRPC 마이크로서비스 연결
    app.connectMicroservice(grpcOptions);

    // 글로벌 파이프 및 인터셉터 설정
    app.useGlobalPipes();
    app.useGlobalInterceptors();

    // 모든 마이크로서비스 시작
    await app.startAllMicroservices();
    
    // HTTP 포트 설정
    const httpPort = process.env.BULLMQ_HTTP_PORT || 3005;
    await app.listen(httpPort);
    
    const grpcPort = process.env.BULLMQ_SERVICE_PORT || 50055;
    logger.log(`🚀 BullMQ Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`);

  } catch (error) {
    logger.error('❌ Failed to start BullMQ Service:', error);
    process.exit(1);
  }
}

bootstrap();
