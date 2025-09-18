import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

/**
 * Partner Service Bootstrap
 *
 * @description
 * - 파트너 관리 서비스의 메인 진입점
 * - HTTP API와 gRPC 마이크로서비스를 동시에 실행
 * - 파트너 등록, 인증, 관리 기능 제공
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // gRPC 마이크로서비스 설정 (내부 서비스용)
  const grpcOptions: MicroserviceOptions = {
    transport: Transport.GRPC,
    options: {
      package: 'partner.v1',
      protoPath: join(process.cwd(), 'libs/proto/partner-service/partner.proto'),
      url: process.env.PARTNER_GRPC_PORT ? `0.0.0.0:${process.env.PARTNER_GRPC_PORT}` : '0.0.0.0:50054',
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
  const port = configService.get('PARTNER_PORT', 3004);
  await app.startAllMicroservices();
  await app.listen(port);

  console.log(`🤝 Partner Service started:`);
  console.log(`   HTTP API: http://localhost:${port}`);
  console.log(`   gRPC API: ${configService.get('PARTNER_GRPC_PORT', '0.0.0.0:50054')}`);
  console.log(`   Database: ${configService.get('PARTNER_DB_NAME', 'partner_service')}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Partner Service:', error);
  process.exit(1);
});
