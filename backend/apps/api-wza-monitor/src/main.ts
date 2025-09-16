import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn'] });

  // gRPC 마이크로서비스 설정
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'wza.monitor.v1',
      protoPath: join(process.cwd(), 'libs/proto/wza-service/wza_monitor.proto'),
      url: process.env.GRPC_BIND || '0.0.0.0:50058',
      loader: { keepCase: false, longs: Number, enums: String, defaults: true, oneofs: true },
    },
  });

  const port = process.env.PORT || 3005;
  await app.startAllMicroservices();
  await app.listen(port);

  console.log(`🚀 Wza Monitor Service started:`);
  console.log(`   HTTP API: http://localhost:${port}`);
  console.log(`   gRPC API: ${process.env.GRPC_BIND || '0.0.0.0:50058'}`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Wza Monitor Service:', error);
  process.exit(1);
});
