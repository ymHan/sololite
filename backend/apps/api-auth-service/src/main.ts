import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 전역 파이프 설정
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // CORS 설정
  app.enableCors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true,
  });

  // Swagger 문서 설정
  const config = new DocumentBuilder()
    .setTitle('Authentication Service API')
    .setDescription('파트너 인증 및 JWT 토큰 관리 서비스')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Authentication', '인증 관련 API')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // 포트 설정
  const port = process.env.PORT || 3001;
  await app.listen(port);

  console.log(`🚀 Authentication Service is running on: http://localhost:${port}`);
  console.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Authentication Service:', error);
  process.exit(1);
});
