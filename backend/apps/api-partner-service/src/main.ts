import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { getProtoPath, GRPC_PACKAGES, GRPC_DEFAULT_PORTS } from '@libs/common/config/grpc';

async function bootstrap() {
  const protoFile = getProtoPath('partner.proto');
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      package: GRPC_PACKAGES.PARTNER,
      protoPath: protoFile,
      url: process.env.GRPC_URL || `0.0.0.0:${GRPC_DEFAULT_PORTS.PARTNER}`,
    },
  });

  await app.listen();
  console.log(
    `gRpc Partner Service is running on port ${process.env.GRPC_URL || GRPC_DEFAULT_PORTS.PARTNER}`,
  );
}

bootstrap();
