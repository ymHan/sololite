import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';
import { 
  bootstrapApp,
  CommonLoggerModule,
  AllExceptionsFilter,
  RequestIdMiddleware 
} from '@libs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  const configService = app.get(ConfigService);

  // 공통 로거 모듈 적용
  const loggerModule = app.get(CommonLoggerModule);
  
  // 글로벌 파이프 설정
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 공통 예외 필터 적용
  const allExceptionsFilter = app.get(AllExceptionsFilter);
  app.useGlobalFilters(allExceptionsFilter);

  // 공통 미들웨어 적용
  const requestIdMiddleware = app.get(RequestIdMiddleware);
  app.use(requestIdMiddleware.use.bind(requestIdMiddleware));

  // gRPC 마이크로서비스 설정 (내부 서비스용)
  const grpcOptions: MicroserviceOptions = {
    transport: Transport.GRPC,
    options: {
      package: 'bullmq.v1',
      protoPath: configService.get('GRPC_PROTO_PATH', 'libs/proto/bullmq-service/bullmq.proto'),
      url: configService.get('GRPC_URL', '0.0.0.0:50051'),
      loader: {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
      },
    },
  };

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 헬스 체크 엔드포인트
  app.getHttpAdapter().get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'api-bullmq',
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  });

  // 공통 부트스트랩 유틸리티 사용
  await bootstrapApp({
    app,
    serviceName: 'SoliLite BullMQ Service',
    defaultPort: 3002,
    swaggerTitle: 'SoliLite BullMQ Service',
    swaggerDescription: 'SoliLite 큐 관리 및 예약 서비스',
    swaggerTags: [
      { name: 'Queue', description: '큐 관리 API' },
      { name: 'Reservation', description: '예약 관리 API' },
      { name: 'Channel', description: '채널 관리 API' },
      { name: 'Health', description: '헬스체크 API' },
    ],
    enableCors: true,
  });

  // gRPC 마이크로서비스 시작
  await app.startAllMicroservices();

  console.log(`🚀 BullMQ Service started:`);
  console.log(`   HTTP API: http://localhost:${configService.get('PORT', 3002)}`);
  console.log(`   gRPC API: ${configService.get('GRPC_URL', '0.0.0.0:50051')}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start BullMQ Service:', error);
  process.exit(1);
});
