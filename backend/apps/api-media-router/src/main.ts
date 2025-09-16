import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

/**
 * Media Router Service Bootstrap
 * 
 * @description
 * - 미디어 라우팅 서비스의 메인 진입점
 * - HTTP API와 gRPC 마이크로서비스를 동시에 실행
 * - 파트너 요청을 받아 최적 노드 선택 및 URL 생성
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // gRPC 마이크로서비스 설정 (내부 서비스용)
  const grpcOptions: MicroserviceOptions = {
    transport: Transport.GRPC,
    options: {
      package: 'media-router.v1',
      protoPath: join(process.cwd(), 'libs/proto/media-router-service/media-router.proto'),
      url: '0.0.0.0:50057',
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

  // HTTP API 설정 (API Gateway용)
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      disableErrorMessages: false,
      validationError: {
        target: false,
        value: false,
      },
    }),
  );

  // CORS 설정
  app.enableCors({
    origin: configService.get('CORS_ORIGIN', '*'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  // 서비스 시작
  const port = configService.get('PORT', 3004);
  await app.startAllMicroservices();
  await app.listen(port);

  console.log(`🚀 Media Router Service started:`);
  console.log(`   HTTP API: http://localhost:${port}`);
  console.log(`   gRPC API: ${configService.get('media-router.grpc.url', '0.0.0.0:50057')}`);
  console.log(`   Database: ${configService.get('media-router.database.database', 'media_router_db')}`);
  console.log(`   Redis: ${configService.get('media-router.redis.host', 'localhost')}:${configService.get('media-router.redis.port', 6379)}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Media Router Service:', error);
  process.exit(1);
});
