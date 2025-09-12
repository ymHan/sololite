import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';
// import { bootstrapApp } from '../../../../libs/common/bootstrap/bootstrap.util';  // 경로 문제로 임시 비활성화

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // gRPC 마이크로서비스 설정 (내부 서비스용)
  const grpcOptions: MicroserviceOptions = {
    transport: Transport.GRPC,
    options: {
      package: 'bullmq.v1',
      protoPath: configService.get('GRPC_PROTO_PATH', 'libs/proto/bullmq-service/bullmq.proto'),
      url: configService.get('GRPC_URL', '0.0.0.0:50051'),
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
    }),
  );

  // CORS 설정
  app.enableCors({
    origin: configService.get('CORS_ORIGIN', '*'),
    credentials: true,
  });

  // 서비스 시작
  const port = configService.get('PORT', 3001);
  await app.startAllMicroservices();
  await app.listen(port);

  console.log(`🚀 BullMQ Service started:`);
  console.log(`   HTTP API: http://localhost:${port}`);
  console.log(`   gRPC API: ${configService.get('GRPC_URL', '0.0.0.0:50051')}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start BullMQ Service:', error);
  process.exit(1);
});
