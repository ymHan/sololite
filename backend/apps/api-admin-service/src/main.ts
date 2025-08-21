import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { getProtoPath, GRPC_PACKAGES, GRPC_DEFAULT_PORTS } from '@common/config/grpc';

async function bootstrap() {
  const protoFile = getProtoPath('admin.proto');
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      package: GRPC_PACKAGES.ADMIN,
      protoPath: protoFile,
      url: process.env.GRPC_URL || `0.0.0.0:${GRPC_DEFAULT_PORTS.ADMIN}`,
    },
  });

  await app.listen();

  // 로거 초기화 완료 로그
  const grpcUrl = process.env.GRPC_URL || `0.0.0.0:${GRPC_DEFAULT_PORTS.ADMIN}`;
  const env = process.env.NODE_ENV || 'development';
  const serviceName = process.env.SERVICE_NAME || 'api-admin-service';

  console.log(`🚀 ${serviceName} is running on ${grpcUrl} in ${env} mode`);
  console.log(`🔍 Log Level: ${process.env.LOG_LEVEL || 'debug'}`);
  console.log(`📦 gRPC Package: ${GRPC_PACKAGES.ADMIN}`);
}

bootstrap();
