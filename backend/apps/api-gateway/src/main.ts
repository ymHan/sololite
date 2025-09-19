import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  const configService = app.get(ConfigService);
  
  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));
  
  // CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });
  
  // Global prefix
  app.setGlobalPrefix('v1');
  
  const port = configService.get('GATEWAY_HTTP_PORT', 3000);
  await app.listen(port);
  
  console.log(`🚀 Gateway service running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Gateway service:', error);
  process.exit(1);
});
