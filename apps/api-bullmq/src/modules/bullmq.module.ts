import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envValidation } from '@libs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullMQService } from '../services/bullmq.service';
import { QueueManagerService } from '../services/queue-manager.service';
import { HealthService } from '../services/health.service';
import { BullMQController } from '../controllers/bullmq.controller';
import { HealthController } from '../controllers/health.controller';
import {
  Channel,
  RecordingReservation,
  ReservationLog,
  QueueSettings,
  QueueStatistics,
  JobMetadata,
} from '@libs/entities/bullmq-service';
import { BullMQDatabaseModule } from '@libs/database';
import { GrpcModule, GrpcServerModule } from '@libs/grpc';
import { SecurityModule } from '@libs/common/security';

/**
 * BullMQ 메인 모듈
 * 
 * 주요 기능:
 * - 큐 관리 서비스: 채널, 예약, 작업 메타데이터 관리
 * - 헬스체크 서비스: 서비스 상태 모니터링
 * - 데이터베이스 설정: Read/Write 분리 아키텍처
 * - gRPC 통신 설정
 * - 환경 설정 관리
 */
@Module({
  imports: [
    // 전역 환경 설정 모듈
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.production', '.env.local'],
      validationSchema: envValidation,
    }),
    
    // BullMQ 전용 데이터베이스 모듈
    BullMQDatabaseModule,
    
    // gRPC 통신 모듈들
    GrpcModule,
    GrpcServerModule,
    
    // 보안 모듈 (Rate Limiting)
    SecurityModule,
    
    // TypeORM 엔티티 설정 (Write DB - 쓰기 전용)
    TypeOrmModule.forFeature(
      [Channel, RecordingReservation, ReservationLog, QueueSettings, QueueStatistics, JobMetadata],
      'write',
    ),
    
    // TypeORM 엔티티 설정 (Read DB - 읽기 전용)
    TypeOrmModule.forFeature(
      [Channel, RecordingReservation, ReservationLog, QueueSettings, QueueStatistics, JobMetadata],
      'read',
    ),
  ],
  
  // 주입할 서비스들
  providers: [BullMQService, QueueManagerService, HealthService],
  
  // 컨트롤러들 (API 엔드포인트)
  controllers: [BullMQController, HealthController],
  
  // 다른 모듈에서 사용할 수 있도록 내보내기
  exports: [BullMQService],
})
export class BullMQModule {}
