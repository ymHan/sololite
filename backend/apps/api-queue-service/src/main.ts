// apps/api-queue-service/src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import { ValidationPipe } from '@nestjs/common';
import { LoggingInterceptor, AllExceptionsFilter } from '@libs/logger';

async function bootstrap() {
  // 초기 부트 로그 손실 방지
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // CommonLoggerModule가 등록한 Winston 로거를 사용
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  // 전역 ValidationPipe 적용 (HTTP, gRPC 모두 적용)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // DTO에 없는 필드는 제거
      transform: true, // DTO 타입으로 변환
      forbidNonWhitelisted: true, // 허용되지 않은 필드가 오면 예외
      transformOptions: {
        enableImplicitConversion: true, // string -> number/date 등 암묵 변환 허용
      },
    }),
  );

  // 전역 로깅/예외 핸들러
  app.useGlobalInterceptors(app.get(LoggingInterceptor));
  app.useGlobalFilters(app.get(AllExceptionsFilter));

  const cs = app.get(ConfigService);
  const host = cs.get<string>('cfg.grpchost') ?? '0.0.0.0';
  const port = cs.get<number>('cfg.grpc.port') ?? 50051;

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'solo.queue',
      // 빌드/실행 경로 안전하게
      protoPath: join(process.cwd(), 'libs/proto/queue-service/queue_service.proto'),
      url: `${host}:${port}`,
    },
  });

  await app.startAllMicroservices();
  await app.listen(cs.get<number>('cfg.http.port') ?? 3001);
}
bootstrap();
