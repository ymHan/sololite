/**
 * FOS Worker Service - 메인 애플리케이션 모듈
 * 
 * 이 모듈은 FOS Worker Service의 모든 컴포넌트를 통합합니다.
 * 
 * 주요 구성 요소:
 * - Controllers: API 엔드포인트 정의
 * - Services: 비즈니스 로직 처리
 * - Modules: 외부 라이브러리 및 공통 모듈
 * - Interceptors/Filters: 전역 미들웨어
 */

import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { FosWorkerController } from './fos-worker/fos-worker.controller';
import { OverlayController } from './overlay/overlay.controller';
import { RtmpController } from './rtmp/rtmp.controller';
import { GStreamerController } from './gstreamer/gstreamer.controller';
import { CommonLoggerModule, LoggingInterceptor, AllExceptionsFilter } from '@logger/index';
import { CommonConfigModule, makeServerJoi } from '@common/config';
import { FosWorkerService } from './fos-worker/fos-worker.service';
import { OverlayService } from './overlay/overlay.service';
import { RtmpService } from './rtmp/rtmp.service';
import { GStreamerService } from './gstreamer/gstreamer.service';
import { WorkerRegistryService } from './redis/worker-registry.service';

@Module({
  imports: [
    // ===== 환경 설정 모듈 =====
    CommonConfigModule.register({
      envFilePath: [
        'apps/api-fos-worker-service/.env',  // 1순위: 서비스별 고유 설정
        '.env.development',                  // 2순위: 개발 환경 공통 설정
        '.env.production',                   // 3순위: 프로덕션 환경 공통 설정
        '.env.common'                        // 4순위: 모든 환경 공통 설정
      ],
      validationSchema: makeServerJoi(),     // 환경 변수 검증 스키마
      load: [],                              // 추가 설정 로더
      isGlobal: true,                        // 전역 모듈로 등록
    }),
    // ===== 공통 모듈들 =====
    CommonLoggerModule,                      // 로깅 모듈
  ],
  // ===== 컨트롤러들 =====
  controllers: [
    FosWorkerController,      // FOS Worker 메인 API
    OverlayController,        // 오버레이 작업 관리 API
    RtmpController,           // RTMP 스트림 처리 API
    GStreamerController,      // GStreamer 파이프라인 관리 API
  ],
  // ===== 서비스들 =====
  providers: [
    FosWorkerService,         // FOS Worker 메인 비즈니스 로직
    OverlayService,           // 오버레이 작업 처리 서비스
    RtmpService,              // RTMP 스트림 처리 서비스
    GStreamerService,         // GStreamer 파이프라인 관리 서비스
    WorkerRegistryService,   // Redis 워커 레지스트리 서비스
    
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
