/**
 * 환경 설정 모듈
 * 
 * FOS Controller Service의 모든 환경 설정을 관리합니다.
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
  
  // ===== FOS Controller 설정 =====
  /** FOS Worker 서비스 엔드포인트 */
  fosWorkerEndpoint: string;
  /** 관리할 미디어 서버 수 */
  mediaServerCount: number;
  /** 미디어 서버 엔드포인트 목록 */
  mediaServerEndpoints: string[];
  
  // ===== 미디어 서버 설정 =====
  /** RTMP 서버 엔드포인트 */
  rtmpServerEndpoint: string;
  /** Wowza Media Server 엔드포인트 */
  wowzaServerEndpoint: string;
  
  // ===== 로드 밸런싱 설정 =====
  /** 스트림 배분 전략 (round-robin, least-connections, weighted, load-based) */
  loadBalancingStrategy: 'round-robin' | 'least-connections' | 'weighted';
  /** 헬스 체크 간격 (밀리초) */
  healthCheckInterval: number;
}

/**
 * 환경 설정 팩토리 함수
 * 
 * 환경 변수에서 설정값을 읽어와 EnvironmentConfig 객체를 생성합니다.
 * 환경 변수가 설정되지 않은 경우 기본값을 사용합니다.
 */
export const environmentConfig = registerAs('environment', (): EnvironmentConfig => ({
  // ===== 서비스 기본 설정 =====
  serviceName: process.env.SERVICE_NAME || 'api-fos-controller-service',
  port: parseInt(process.env.PORT || '3005', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL || 'info',
  
  // ===== CORS 설정 =====
  corsOrigin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
  corsCredentials: process.env.CORS_CREDENTIALS === 'true',
  
  // ===== Swagger 설정 =====
  swaggerEnabled: process.env.SWAGGER_ENABLED !== 'false',
  swaggerTitle: process.env.SWAGGER_TITLE || 'FOS Controller Service API',
  swaggerDescription: process.env.SWAGGER_DESCRIPTION || 'FOS Controller Service for Media Distribution Management',
  swaggerVersion: process.env.SWAGGER_VERSION || '1.0.0',
  swaggerPath: process.env.SWAGGER_PATH || 'api-docs',
  
  // ===== 검증 설정 =====
  validationWhitelist: process.env.VALIDATION_WHITELIST !== 'false',
  validationTransform: process.env.VALIDATION_TRANSFORM !== 'false',
  validationForbidNonWhitelisted: process.env.VALIDATION_FORBID_NON_WHITELISTED === 'true',
  validationForbidUnknownValues: process.env.VALIDATION_FORBID_UNKNOWN_VALUES === 'true',
  
  // ===== FOS Controller 설정 =====
  fosWorkerEndpoint: process.env.FOS_WORKER_ENDPOINT || 'http://localhost:3006',
  mediaServerCount: parseInt(process.env.MEDIA_SERVER_COUNT || '4', 10),
  mediaServerEndpoints: process.env.MEDIA_SERVER_ENDPOINTS 
    ? process.env.MEDIA_SERVER_ENDPOINTS.split(',') 
    : [
        'http://localhost:4001',
        'http://localhost:4002', 
        'http://localhost:4003',
        'http://localhost:4004'
      ],
  
  // ===== 미디어 서버 설정 =====
  rtmpServerEndpoint: process.env.RTMP_SERVER_ENDPOINT || 'rtmp://localhost:1935',
  wowzaServerEndpoint: process.env.WOWZA_SERVER_ENDPOINT || 'http://localhost:8086',
  
  // ===== 로드 밸런싱 설정 =====
  loadBalancingStrategy: (process.env.LOAD_BALANCING_STRATEGY as any) || 'round-robin',
  healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000', 10),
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

