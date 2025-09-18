import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from '@libs/common/filters';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  const configService = app.get(ConfigService);

  // 글로벌 파이프 설정
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 공통 예외 필터 적용
  app.useGlobalFilters(new GlobalExceptionFilter());

  // gRPC 마이크로서비스 설정 (내부 서비스용)
  const grpcOptions: MicroserviceOptions = {
    transport: Transport.GRPC,
    options: {
      package: 'bullmq.v1',
      protoPath: configService.get('GRPC_PROTO_PATH', 'libs/proto/bullmq-service/bullmq.proto'),
      url: configService.get('GRPC_URL', '0.0.0.0:50055'),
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

  // CORS 설정
  app.enableCors();

  // 서비스 시작
  const port = configService.get('PORT', 3006);
  await app.listen(port);

  // gRPC 마이크로서비스 시작
  await app.startAllMicroservices();

  console.log(`🚀 BullMQ Service started:`);

  console.log(`   HTTP API: http://localhost:${configService.get('PORT', 3006)}`);

  console.log(`   gRPC API: ${configService.get('GRPC_URL', '0.0.0.0:50055')}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start BullMQ Service:', error);
  // eslint-disable-next-line no-undef
  process.exit(1);
});
