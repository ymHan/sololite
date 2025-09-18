import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

/**
 * Camera Service 애플리케이션 진입점
 *
 * @description
 * - 카메라 도메인의 모델/장치/네트워크 인터페이스/스트림 프로필/퍼블리시 타깃/
 *   펌웨어/헬스체크 관리와 감사 로그 조회 기능을 제공하는 gRPC 서비스
 * - camera_service.sql 스키마 기반으로 구성된 완전한 CRUD API
 * - 멀티테넌트 지원 (파트너별 장치 관리)
 * - 감사 로그 및 상태 변경 이력 추적
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    // gRPC 마이크로서비스로 애플리케이션 생성
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
      transport: Transport.GRPC,
      options: {
        package: 'camera',
        protoPath: join(__dirname, '../../../libs/proto/camera-service/camera.proto'),
        url: process.env.CAMERA_GRPC_PORT ? `0.0.0.0:${process.env.CAMERA_GRPC_PORT}` : '0.0.0.0:50053',
        loader: {
          keepCase: true,
          longs: String,
          enums: String,
          defaults: true,
          oneofs: true,
        },
      },
    });

    // 글로벌 파이프 설정
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        disableErrorMessages: process.env.NODE_ENV === 'production',
      }),
    );

    // gRPC 서비스 시작
    await app.listen();

    logger.log(`🎥 Camera Service started on gRPC port ${process.env.CAMERA_GRPC_PORT ? `0.0.0.0:${process.env.CAMERA_GRPC_PORT}` : '0.0.0.0:50053'}`);
    logger.log(`📊 Database: ${process.env.DATABASE_URL?.split('@')[1] || 'localhost'}`);
    logger.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  } catch (error) {
    logger.error('Failed to start Camera Service:', error);
    process.exit(1);
  }
}

bootstrap();
