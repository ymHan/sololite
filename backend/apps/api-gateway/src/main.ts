import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Sololite API Gateway')
    .setDescription('Sololite API Gateway - 통합 API 문서')
    .setVersion('1.0')
    .addTag('admin', '관리자 서비스 API')
    .addTag('auth', '인증 서비스 API')
    .addTag('partner', '파트너 서비스 API')
    .addTag('camera', '카메라 서비스 API')
    .addTag('media', '미디어 서비스 API')
    .addTag('queue', '큐 서비스 API')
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
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  await app.listen(process.env.PORT || 3000);
  
  // 로거 초기화 완료 로그
  const port = process.env.PORT || 3000;
  const env = process.env.NODE_ENV || 'development';
  const serviceName = process.env.SERVICE_NAME || 'api-gateway';
  
  console.log(`🚀 ${serviceName} is running on port ${port} in ${env} mode`);
  console.log(`📚 API Documentation: http://localhost:${port}/api-docs`);
  console.log(`🔍 Log Level: ${process.env.LOG_LEVEL || 'debug'}`);
}

bootstrap();
