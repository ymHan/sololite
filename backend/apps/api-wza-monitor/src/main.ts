import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn'] });

  // gRPC 마이크로서비스 설정
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'wza.monitor.v1',
      protoPath: join(process.cwd(), 'libs/proto/wza-service/wza_monitor.proto'),
      url: process.env.WZA_MONITOR_GRPC_PORT ? `0.0.0.0:${process.env.WZA_MONITOR_GRPC_PORT}` : '0.0.0.0:50058',
      loader: { keepCase: false, longs: Number, enums: String, defaults: true, oneofs: true },
    },
  });

  // Swagger 설정
  const config = new DocumentBuilder()
    .setTitle('Wza Monitor API')
    .setDescription('Wowza Streaming Engine 모니터링 서비스 API')
    .setVersion('1.0')
    .addTag('monitor', '모니터링 관련 API')
    .addTag('metrics', '메트릭 수집 관련 API')
    .addTag('health', '헬스 체크 관련 API')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = process.env.WZA_MONITOR_PORT || 3005;
  await app.startAllMicroservices();
  await app.listen(port);

  console.log(`🚀 Wza Monitor Service started:`);
  console.log(`   HTTP API: http://localhost:${port}`);
  console.log(`   gRPC API: ${process.env.WZA_MONITOR_GRPC_PORT ? `0.0.0.0:${process.env.WZA_MONITOR_GRPC_PORT}` : '0.0.0.0:50058'}`);
  console.log(`   API Docs: http://localhost:${port}/api/docs`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Wza Monitor Service:', error);
  process.exit(1);
});
