import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { GrpcServerService } from '@libs/grpc';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // gRPC 서버 설정
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createMediaRouterServerOptions();

  // gRPC 마이크로서비스 연결
  app.connectMicroservice(grpcOptions);

  // 글로벌 설정
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // CORS 설정
  app.enableCors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  });

  // API 문서 설정
  const config = new DocumentBuilder()
    .setTitle('SoloLite Media Router API')
    .setDescription('미디어 라우터 서비스 API 문서')
    .setVersion('1.0.0')
    .addTag('Media Router', '미디어 라우트 관리')
    .addTag('Stream Management', '스트림 관리')
    .addTag('Health Check', '헬스 체크')
    .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'api-key')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // 글로벌 프리픽스 설정
  const globalPrefix = 'api/media-router';
  app.setGlobalPrefix(globalPrefix);

  // 모든 마이크로서비스 시작
  await app.startAllMicroservices();

  // 포트 설정
  const port = process.env.MEDIA_ROUTER_PORT || 3007;
  const grpcPort = process.env.MEDIA_ROUTER_GRPC_PORT || 50057;
  await app.listen(port);

  Logger.log(`🚀 Media Router service is running on: http://localhost:${port}/${globalPrefix}`);
  Logger.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
  Logger.log(`🔗 gRPC Server: localhost:${grpcPort}`);
}

bootstrap().catch((error) => {
  console.error('Failed to start Media Router Service:', error);
  process.exit(1);
});
