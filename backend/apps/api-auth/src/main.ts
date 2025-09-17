import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  // Create HTTP application
  const app = await NestFactory.create(AppModule);

  // Create gRPC microservice
  const grpcApp = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'auth',
        protoPath: join(__dirname, '../../libs/proto/auth-service/auth.proto'),
        url: process.env['AUTH_SERVICE_URL'] || '0.0.0.0:50055',
        loader: {
          keepCase: true,
          longs: String,
          enums: String,
          defaults: true,
          oneofs: true,
        },
      },
    },
  );

  // Start both applications
  await Promise.all([
    app.listen(process.env['AUTH_HTTP_PORT'] || 3005),
    grpcApp.listen(),
  ]);

  console.log(`🚀 Auth Service HTTP running on: ${process.env['AUTH_HTTP_PORT'] || 3005}`);
  console.log(`🚀 Auth Service gRPC running on: ${process.env['AUTH_SERVICE_URL'] || '0.0.0.0:50055'}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Auth Service:', error);
  process.exit(1);
});
