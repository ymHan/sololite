import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GrpcServerService } from '@libs/grpc/server';
import { AllExceptionsFilter, LoggingInterceptor } from '@libs/shared';
import { CorsConfig } from '@libs/common/security/cors.config';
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

  // 보안 강화된 CORS 설정 (환경변수 기반)
  app.enableCors(CorsConfig.createStandardConfig(configService));

  // Connect gRPC microservice
  const grpcOptions = grpcServerService.createWzaMonitorServerOptions();
  app.connectMicroservice(grpcOptions);

  // Start all microservices
  await app.startAllMicroservices();

  // Start HTTP server
  const httpPort = configService.get('WZA_MONITOR_HTTP_PORT', 3007);
  const grpcPort = configService.get('WZA_MONITOR_SERVICE_PORT', 50057);
  await app.listen(httpPort);

  logger.log(
    `🚀 WZA Monitor Service is running on gRPC port ${grpcPort} and HTTP port ${httpPort}`,
  );
}

bootstrap().catch((error) => {
  console.error('Failed to start WZA Monitor Service:', error);
  process.exit(1);
});
