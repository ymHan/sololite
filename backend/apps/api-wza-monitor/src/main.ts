import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GrpcServerService } from '@libs/grpc/server';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { WzaMonitorModule } from './modules/wza-monitor.module';

async function bootstrap() {
  const logger = new Logger('WzaMonitorBootstrap');
  const app = await NestFactory.create(WzaMonitorModule);

  const configService = app.get(ConfigService);
  const grpcServerService = app.get(GrpcServerService);

  // Global pipes and interceptors
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // CORS configuration
  app.enableCors({
    origin: configService.get('CORS_ORIGIN', 'http://localhost:3000'),
    credentials: configService.get('CORS_CREDENTIALS', true),
  });

  // Connect gRPC microservice
  const grpcOptions = grpcServerService.createWzaMonitorServerOptions();
  app.connectMicroservice(grpcOptions);

  // Start all microservices
  await app.startAllMicroservices();

  // Start HTTP server
  const httpPort = configService.get('WZA_MONITOR_HTTP_PORT', 3001);
  await app.listen(httpPort);

  logger.log(`🚀 WZA Monitor Service is running on gRPC port 50051 and HTTP port ${httpPort}`);
}

bootstrap().catch((error) => {
  console.error('Failed to start WZA Monitor Service:', error);
  process.exit(1);
});
