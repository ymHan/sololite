import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

/**
 * Partner Service Bootstrap
 *
 * @description
 * - 파트너 서비스의 메인 진입점
 * - HTTP API와 gRPC 마이크로서비스를 동시에 실행
 * - 완전한 MSA 아키텍처를 위한 하이브리드 서비스 구조
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // gRPC 마이크로서비스 설정 (내부 서비스용)
  const grpcOptions: MicroserviceOptions = {
    transport: Transport.GRPC,
    options: {
      package: configService.get('partner.grpc.package', 'partner.v1'),
      protoPath: configService.get(
        'partner.grpc.protoPath',
        'libs/proto/partner-service/partner.proto',
      ),
      url: configService.get('partner.grpc.url', '0.0.0.0:50053'),
      loader: {
        keepCase: configService.get('partner.grpc.keepCase', true),
        longs: String,
        enums: String,
        defaults: configService.get('partner.grpc.defaults', true),
        oneofs: configService.get('partner.grpc.oneofs', true),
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
  const port = configService.get('PORT', 3003);
  await app.startAllMicroservices();
  await app.listen(port);

  console.log(`🚀 Partner Service started:`);

  console.log(`   HTTP API: http://localhost:${port}`);

  console.log(`   gRPC API: ${configService.get('partner.grpc.url', '0.0.0.0:50053')}`);

  console.log(`   Database: ${configService.get('partner.database.database', 'partner_db')}`);

  console.log(
    `   Redis: ${configService.get('partner.redis.host', 'localhost')}:${configService.get('partner.redis.port', 6379)}`,
  );
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start Partner Service:', error);
  // eslint-disable-next-line no-undef
  process.exit(1);
});
