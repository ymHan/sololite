import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';
import { MediaRouterExceptionFilter } from './filters/media-router-exception.filter';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { PerformanceInterceptor } from './interceptors/performance.interceptor';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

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
      url: process.env.MEDIA_ROUTER_GRPC_PORT ? `0.0.0.0:${process.env.MEDIA_ROUTER_GRPC_PORT}` : '0.0.0.0:50057',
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

  // 전역 예외 필터 및 인터셉터 설정
  app.useGlobalFilters(new MediaRouterExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(), new PerformanceInterceptor());

  // Swagger API 문서화 설정
  const config = new DocumentBuilder()
    .setTitle('Media Router API')
    .setDescription('미디어 라우팅 서비스 API 문서')
    .setVersion('1.0')
    .addTag('media-router', '미디어 라우팅 관련 API')
    .addTag('stream', '스트림 URL 생성 관련 API')
    .addTag('ingest', '인제스트 URL 생성 관련 API')
    .addTag('playback', '플레이백 URL 생성 관련 API')
    .addTag('health', '헬스 체크 관련 API')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'X-API-Key',
        in: 'header',
        description: 'Enter API key',
      },
      'api-key',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
    },
  });

  // CORS 설정
  app.enableCors({
    origin: configService.get('CORS_ORIGIN', '*'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  // 서비스 시작
  const port = configService.get('MEDIA_ROUTER_PORT', 3007);
  await app.startAllMicroservices();
  await app.listen(port);

  console.log(`🚀 Media Router Service started:`);
  console.log(`   HTTP API: http://localhost:${port}`);
  console.log(`   API Docs: http://localhost:${port}/api/docs`);
  console.log(`   gRPC API: ${configService.get('media-router.grpc.url', '0.0.0.0:50057')}`);
  console.log(
    `   Database: ${configService.get('media-router.database.database', 'media_router_db')}`,
  );
  console.log(
    `   Redis: ${configService.get('media-router.redis.host', 'localhost')}:${configService.get('media-router.redis.port', 6379)}`,
  );
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Media Router Service:', error);
  process.exit(1);
});
