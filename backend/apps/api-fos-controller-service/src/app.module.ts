/**
 * FOS Controller Service - 메인 애플리케이션 모듈
 * 
 * 이 모듈은 FOS Controller Service의 모든 컴포넌트를 통합합니다.
 * 
 * 주요 구성 요소:
 * - Controllers: API 엔드포인트 정의
 * - Services: 비즈니스 로직 처리
 * - Modules: 외부 라이브러리 및 공통 모듈
 * - Interceptors/Filters: 전역 미들웨어
 */

import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_FILTER, APP_GUARD } from '@nestjs/core';
import { FosControllerController } from './fos-controller/fos-controller.controller';
import { MediaDistributionController } from './media-distribution/media-distribution.controller';
import { FosWorkerController } from './fos-worker/fos-worker.controller';
import { GrpcClientFactoryModule } from '@libs/grpc/client-factory.module';
import { 
  CommonLoggerModule, 
  LoggingInterceptor, 
  AllExceptionsFilter 
} from '@logger/index';
import { CommonConfigModule, makeServerJoi } from '@common/config';
import { FosControllerService } from './fos-controller/fos-controller.service';
import { MediaDistributionService } from './media-distribution/media-distribution.service';
import { FosWorkerService } from './fos-worker/fos-worker.service';
import { WowzaMonitorService } from './common/services/wowza-monitor.service';
import { RedisService } from './common/services/redis.service';
import { ConsistentHashService } from './common/services/consistent-hash.service';
import { CameraDestinationService } from './common/services/camera-destination.service';

@Module({
  imports: [
    // ===== 환경 설정 모듈 =====
    CommonConfigModule.register({
      envFilePath: [
        'apps/api-fos-controller-service/.env',  // 1순위: 서비스별 고유 설정
        '.env.development',                     // 2순위: 개발 환경 공통 설정
        '.env.production',                      // 3순위: 프로덕션 환경 공통 설정
        '.env.common'                           // 4순위: 모든 환경 공통 설정
      ],
      validationSchema: makeServerJoi(),        // 환경 변수 검증 스키마
      load: [],                                 // 추가 설정 로더
      isGlobal: true,                           // 전역 모듈로 등록
    }),
    // ===== 공통 모듈들 =====
    CommonLoggerModule,                         // 로깅 모듈
    GrpcClientFactoryModule                     // gRPC 클라이언트 팩토리
  ],
  // ===== 컨트롤러들 =====
  controllers: [
    FosControllerController,      // FOS Controller 메인 API
    MediaDistributionController,  // 미디어 배분 관리 API
    FosWorkerController,         // FOS Worker 관리 API
  ],
  // ===== 서비스들 =====
  providers: [
    FosControllerService,         // FOS Controller 메인 비즈니스 로직
    MediaDistributionService,     // 미디어 서버 로드 밸런싱 서비스
    FosWorkerService,            // FOS Worker 관리 서비스
    WowzaMonitorService,         // Wowza 서버 모니터링 서비스
    RedisService,                // Redis TTL 기반 워커 관리 서비스
    ConsistentHashService,       // 일관성 해시 + 가중치 분배 정책 서비스
    CameraDestinationService,    // 카메라 자동 목적지 제어 서비스
    
    // ===== 전역 미들웨어 =====
    // 전역 로깅 인터셉터 - 모든 요청/응답 로깅
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    // 전역 예외 필터 - 모든 예외 처리 및 로깅
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}

