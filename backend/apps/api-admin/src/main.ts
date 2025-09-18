import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      package: 'admin',
      protoPath: join(__dirname, '../../../libs/generated/admin-service/admin.proto'),
      url: process.env.ADMIN_GRPC_PORT ? `0.0.0.0:${process.env.ADMIN_GRPC_PORT}` : '0.0.0.0:50052',
    },
  });

  await app.listen();
  console.log(`Admin service is running on ${process.env.ADMIN_GRPC_PORT ? `0.0.0.0:${process.env.ADMIN_GRPC_PORT}` : '0.0.0.0:50052'}`);
}

bootstrap();
