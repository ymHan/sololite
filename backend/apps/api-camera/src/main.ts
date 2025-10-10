import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { GrpcServerService } from '@libs/grpc/server';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { CorsConfig } from '@libs/common/security/cors.config';
import { CameraModule } from './modules/camera.module';

async function bootstrap() {
  const app = await NestFactory.create(CameraModule);
  const configService = app.get(ConfigService);

  // 보안 강화된 CORS 설정 (환경변수 기반)
  app.enableCors(CorsConfig.createStandardConfig(configService));

  // gRPC 서버 설정
  const grpcServerService = app.get(GrpcServerService);
  const grpcOptions = grpcServerService.createCameraServerOptions();

  app.connectMicroservice(grpcOptions);
  await app.startAllMicroservices();

  // 글로벌 파이프 설정
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger 설정
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Camera Service API')
    .setDescription('카메라 관리 및 제어를 위한 API 문서')
    .setVersion('1.0')
    .addTag('Camera', '카메라 관리 및 제어')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  // HTTP 서버 시작
  const httpPort = configService.get('CAMERA_HTTP_PORT', 3006);

  await app.listen(httpPort);

  console.log(
    `🚀 Camera Service is running on gRPC port ${configService.get('CAMERA_SERVICE_PORT', 50056)} and HTTP port ${httpPort}`,
  );
  console.log(`📚 Swagger documentation available at http://localhost:${httpPort}/api/docs`);
}

bootstrap().catch((error) => {
  console.error('Failed to start Camera Service:', error);
  process.exit(1);
});
