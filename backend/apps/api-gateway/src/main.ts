import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // 글로벌 파이프 설정
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // CORS 설정
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  // Swagger 설정
  const config = new DocumentBuilder()
    .setTitle('SoloLite API Gateway')
    .setDescription('SoloLite 마이크로서비스 API Gateway 문서')
    .setVersion('1.0')
    .addTag('auth', '인증 관련 API')
    .addTag('health', '헬스체크 API')
    .addTag('camera', '카메라 관리 API')
    .addTag('wza-monitor', 'WZA 모니터링 API')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = parseInt(process.env.GATEWAY_PORT || '3000', 10);

  // 포트 충돌 방지
  try {
    await app.listen(port);
    logger.log(`🚀 API Gateway is running on port ${port}`);
    logger.log(`📚 Swagger UI available at http://localhost:${port}/api/docs`);
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code === 'EADDRINUSE') {
      const nextPort = port + 1;
      logger.error(`Port ${port} is already in use. Trying port ${nextPort}`);
      await app.listen(nextPort);
      logger.log(`🚀 API Gateway is running on port ${nextPort}`);
      logger.log(`📚 Swagger UI available at http://localhost:${nextPort}/api/docs`);
    } else {
      throw error;
    }
  }
}

bootstrap().catch((error) => {
  console.error('Failed to start API Gateway:', error);
  process.exit(1);
});
