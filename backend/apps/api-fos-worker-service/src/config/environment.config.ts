/**
 * 환경 설정 모듈
 * 
 * FOS Worker Service의 모든 환경 설정을 관리합니다.
 * 환경 변수를 통해 서비스 동작을 제어할 수 있습니다.
 */

import { registerAs } from '@nestjs/config';

/**
 * 환경 설정 인터페이스
 * 
 * 서비스에서 사용하는 모든 설정값들의 타입을 정의합니다.
 */
export interface EnvironmentConfig {
  // ===== 서비스 기본 설정 =====
  /** 서비스 이름 */
  serviceName: string;
  /** 서비스가 리스닝할 포트 */
  port: number;
  /** 서비스가 바인딩할 호스트 주소 */
  host: string;
  /** 실행 환경 (development, production, test) */
  nodeEnv: string;
  /** 로그 레벨 (error, warn, info, debug, verbose) */
  logLevel: string;
  
  // ===== CORS 설정 =====
  /** 허용할 도메인 목록 */
  corsOrigin: string[];
  /** 쿠키/인증 정보 포함 허용 여부 */
  corsCredentials: boolean;
  
  // ===== Swagger 설정 =====
  /** Swagger API 문서 활성화 여부 */
  swaggerEnabled: boolean;
  /** API 문서 제목 */
  swaggerTitle: string;
  /** API 문서 설명 */
  swaggerDescription: string;
  /** API 버전 */
  swaggerVersion: string;
  /** API 문서 경로 */
  swaggerPath: string;
  
  // ===== 검증 설정 =====
  /** DTO에 정의된 속성만 허용 여부 */
  validationWhitelist: boolean;
  /** 자동 타입 변환 활성화 여부 */
  validationTransform: boolean;
  /** 정의되지 않은 속성 금지 여부 */
  validationForbidNonWhitelisted: boolean;
  /** 알 수 없는 값 금지 여부 */
  validationForbidUnknownValues: boolean;
  
  // ===== FOS Worker 설정 =====
  /** FOS Controller 서비스 엔드포인트 */
  fosControllerEndpoint: string;
  /** Worker ID (고유 식별자) */
  workerId: string;
  /** Worker 이름 */
  workerName: string;
  /** 최대 동시 처리 가능 작업 수 */
  maxConcurrentJobs: number;
  
  // ===== RTMP 설정 =====
  /** RTMP 입력 스트림 엔드포인트 */
  rtmpInputEndpoint: string;
  /** RTMP 입력 포트 */
  rtmpInputPort: number;
  /** RTMP 입력 애플리케이션 이름 */
  rtmpInputApp: string;
  
  // ===== GStreamer 설정 =====
  /** GStreamer 파이프라인 설정 파일 경로 */
  gstreamerPipelineConfig: string;
  /** GStreamer 플러그인 경로 */
  gstreamerPluginPath: string;
  /** GStreamer 로그 레벨 */
  gstreamerLogLevel: string;
  
  // ===== Wowza 설정 =====
  /** Wowza Media Server 엔드포인트 */
  wowzaServerEndpoint: string;
  /** Wowza 스트림 이름 */
  wowzaStreamName: string;
  /** Wowza 애플리케이션 이름 */
  wowzaAppName: string;
  
  // ===== 오버레이 설정 =====
  /** 기본 오버레이 텍스트 */
  defaultOverlayText: string;
  /** 기본 오버레이 폰트 */
  defaultOverlayFont: string;
  /** 기본 오버레이 폰트 크기 */
  defaultOverlayFontSize: number;
  /** 기본 오버레이 색상 */
  defaultOverlayColor: string;
  
  // ===== 모니터링 설정 =====
  /** 헬스 체크 간격 (밀리초) */
  healthCheckInterval: number;
  /** 작업 상태 업데이트 간격 (밀리초) */
  jobStatusUpdateInterval: number;
}

/**
 * 환경 설정 팩토리 함수
 * 
 * 환경 변수에서 설정값을 읽어와 EnvironmentConfig 객체를 생성합니다.
 * 환경 변수가 설정되지 않은 경우 기본값을 사용합니다.
 */
export const environmentConfig = registerAs('environment', (): EnvironmentConfig => ({
  // ===== 서비스 기본 설정 =====
  serviceName: process.env.SERVICE_NAME || 'api-fos-worker-service',
  port: parseInt(process.env.PORT || '3006', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL || 'info',
  
  // ===== CORS 설정 =====
  corsOrigin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
  corsCredentials: process.env.CORS_CREDENTIALS === 'true',
  
  // ===== Swagger 설정 =====
  swaggerEnabled: process.env.SWAGGER_ENABLED !== 'false',
  swaggerTitle: process.env.SWAGGER_TITLE || 'FOS Worker Service API',
  swaggerDescription: process.env.SWAGGER_DESCRIPTION || 'FOS Worker Service for Overlay Processing',
  swaggerVersion: process.env.SWAGGER_VERSION || '1.0.0',
  swaggerPath: process.env.SWAGGER_PATH || 'api-docs',
  
  // ===== 검증 설정 =====
  validationWhitelist: process.env.VALIDATION_WHITELIST !== 'false',
  validationTransform: process.env.VALIDATION_TRANSFORM !== 'false',
  validationForbidNonWhitelisted: process.env.VALIDATION_FORBID_NON_WHITELISTED === 'true',
  validationForbidUnknownValues: process.env.VALIDATION_FORBID_UNKNOWN_VALUES === 'true',
  
  // ===== FOS Worker 설정 =====
  fosControllerEndpoint: process.env.FOS_CONTROLLER_ENDPOINT || 'http://localhost:3005',
  workerId: process.env.WORKER_ID || `worker-${Date.now()}`,
  workerName: process.env.WORKER_NAME || 'FOS Worker 1',
  maxConcurrentJobs: parseInt(process.env.MAX_CONCURRENT_JOBS || '3', 10),
  
  // ===== RTMP 설정 =====
  rtmpInputEndpoint: process.env.RTMP_INPUT_ENDPOINT || 'rtmp://localhost:1935',
  rtmpInputPort: parseInt(process.env.RTMP_INPUT_PORT || '1935', 10),
  rtmpInputApp: process.env.RTMP_INPUT_APP || 'live',
  
  // ===== GStreamer 설정 =====
  gstreamerPipelineConfig: process.env.GSTREAMER_PIPELINE_CONFIG || './config/gstreamer-pipeline.json',
  gstreamerPluginPath: process.env.GSTREAMER_PLUGIN_PATH || '/usr/lib/gstreamer-1.0',
  gstreamerLogLevel: process.env.GSTREAMER_LOG_LEVEL || 'WARNING',
  
  // ===== Wowza 설정 =====
  wowzaServerEndpoint: process.env.WOWZA_SERVER_ENDPOINT || 'rtmp://localhost:1935',
  wowzaStreamName: process.env.WOWZA_STREAM_NAME || 'overlay',
  wowzaAppName: process.env.WOWZA_APP_NAME || 'live',
  
  // ===== 오버레이 설정 =====
  defaultOverlayText: process.env.DEFAULT_OVERLAY_TEXT || 'FOS Overlay',
  defaultOverlayFont: process.env.DEFAULT_OVERLAY_FONT || 'Sans',
  defaultOverlayFontSize: parseInt(process.env.DEFAULT_OVERLAY_FONT_SIZE || '24', 10),
  defaultOverlayColor: process.env.DEFAULT_OVERLAY_COLOR || 'white',
  
  // ===== 모니터링 설정 =====
  healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000', 10),
  jobStatusUpdateInterval: parseInt(process.env.JOB_STATUS_UPDATE_INTERVAL || '5000', 10),
}));

/**
 * 환경 설정 조회 함수
 * 
 * @returns EnvironmentConfig 객체
 */
export const getConfig = (): EnvironmentConfig => {
  const config = environmentConfig();
  return config;
};
