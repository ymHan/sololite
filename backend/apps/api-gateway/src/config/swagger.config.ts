/**
 * Swagger API 문서 설정
 */

/**
 * Swagger 기본 설정값
 */
export const SWAGGER_DEFAULT_CONFIG = {
  USER: 'admin',
  PASSWORD: 'swagger123!@#',
  ENABLED: true,
  AUTH_ENABLED: true,
};

export const SWAGGER_V1_DESCRIPTION = `
SoloLite 마이크로서비스 통합 API 문서 (v1.0.0)

## 서비스 개요
- **인증 서비스**: 사용자 인증, 로그인, API 키 관리
- **관리자 서비스**: 시스템 관리, 관리자 계정 관리, 설정
- **카메라 서비스**: 카메라 모델, 디바이스, 펌웨어 관리
- **파트너 서비스**: 파트너 관리 및 권한 설정
- **파일 업로드 서비스**: 파일 업로드 및 관리
- **미디어 라우터 서비스**: 미디어 스트림 라우팅
- **WZA 모니터 서비스**: Wowza 서버 모니터링
- **BullMQ 서비스**: 큐 관리 및 작업 처리

## 인증 방식
- **Bearer Token**: JWT 토큰 기반 인증
- **API Key**: X-API-Key 헤더를 통한 API 키 인증

## API 버전 정보
- **현재 버전**: v1.0.0
- **상태**: 안정 (Stable)
- **출시일**: 2025-10-01
- **지원 종료**: 미정
- **문서 경로**: /api/v1/docs

## 다음 버전
- **v2**: 개발 중 (예정 경로: /api/v2/docs)
`;

export const SWAGGER_V2_DESCRIPTION = `
SoloLite 마이크로서비스 통합 API 문서 (v2.0.0)

## 주요 변경사항
- GraphQL 지원 추가
- WebSocket 실시간 통신
- 향상된 보안 및 성능

## API 버전 정보
- **현재 버전**: v2.0.0
- **상태**: 개발 중 (Beta)
- **문서 경로**: /api/v2/docs
`;

/**
 * Swagger 태그 정의
 */
export const SWAGGER_TAGS = [
  // Auth - 인증 서비스
  { name: 'Auth - 회원가입', description: '사용자 회원가입 및 등록' },
  { name: 'Auth - 로그인', description: '로그인 및 로그아웃' },
  { name: 'Auth - 토큰', description: 'JWT 토큰 관리 (갱신, 검증, 세션)' },
  { name: 'Auth - 프로필', description: '사용자 프로필 조회 및 수정' },
  { name: 'Auth - API 키', description: 'API 키 생성 및 관리' },

  // Admin - 관리자 서비스
  { name: 'Admin - 관리', description: '관리자 대시보드 및 일반 관리' },
  { name: 'Admin - 사용자', description: '사용자 계정 관리 (CRUD)' },
  { name: 'Admin - 시스템 설정', description: '시스템 설정 및 환경 변수' },
  { name: 'Admin - 감사 로그', description: '시스템 로그 조회 및 감사' },

  // Partner - 파트너 서비스
  { name: 'Partner - 관리', description: '파트너 계정 등록 및 관리' },
  { name: 'Partner - 권한', description: '파트너 권한 및 접근 제어' },
  { name: 'Partner - 통계', description: '파트너 통계 및 리포트' },

  // BullMQ - 큐 관리 서비스
  { name: 'BullMQ - 큐', description: '큐 생성, 조회, 관리' },
  { name: 'BullMQ - 작업', description: '작업 추가, 조회, 상태 관리' },
  { name: 'BullMQ - 스케줄링', description: '스케줄링 및 반복 작업' },
  { name: 'BullMQ - 모니터링', description: '큐 상태 모니터링 및 통계' },

  // File Upload - 파일 업로드 서비스
  { name: 'File Upload - 업로드', description: '파일 업로드 (단일/멀티)' },
  { name: 'File Upload - 다운로드', description: '파일 다운로드 및 스트리밍' },
  { name: 'File Upload - 관리', description: '파일 목록, 검색, 삭제' },
  { name: 'File Upload - 메타데이터', description: '파일 메타데이터 관리' },
  { name: 'File Upload - 저장소', description: '스토리지 용량 및 정책 관리' },

  // Media Router - 미디어 라우터 서비스
  { name: 'Media Router - 미디어 라우터', description: '미디어 스트림 라우팅 및 관리' },

  // WZA Monitor - Wowza 모니터링 서비스
  { name: 'WZA Monitor - 모니터링', description: 'Wowza 서버 및 스트림 모니터링' },

  // Camera - 카메라 서비스
  { name: 'Camera - 헬스체크', description: '카메라 서비스 기본 기능 및 헬스체크' },
  { name: 'Camera - 모델 관리', description: '카메라 모델 등록 및 관리' },
  { name: 'Camera - 장치 관리', description: '카메라 디바이스 등록, 관리, 일괄 등록' },
  { name: 'Camera - 네트워크', description: '네트워크 인터페이스 설정' },
  { name: 'Camera - 스트림 프로필', description: '스트림 프로필 설정' },
  { name: 'Camera - 발행 대상', description: '스트림 송출 목적지 관리' },
  { name: 'Camera - 모니터링', description: '디바이스 모니터링 및 감사 로그' },
  { name: 'Camera - 펌웨어 관리', description: '펌웨어 버전 관리' },
  { name: 'Camera - 펌웨어 업데이트', description: '펌웨어 업데이트 및 롤백' },

  // System - 시스템 공통
  { name: 'Health - 헬스체크', description: 'Gateway 및 서비스 상태 확인' },
  { name: 'Version - API 버전', description: 'API 버전 정보 및 호환성' },
  { name: 'Circuit Breaker - 서킷 브레이커', description: '서비스 장애 대응 및 상태 관리' },

  // Documentation - 문서 및 도구
  { name: 'Auth Guide - 인증 가이드', description: 'JWT 및 API 키 사용법' },
  { name: 'Postman - API 테스트', description: 'Postman 컬렉션 다운로드' },
  { name: 'SDK - 클라이언트 SDK', description: '다양한 언어의 SDK 생성' },
];

/**
 * Swagger 서버 설정
 */
export const SWAGGER_SERVERS = [
  { url: 'http://localhost:3000', description: '개발 환경' },
  { url: 'https://api.aisportstv.co.kr', description: '프로덕션 환경' },
];

/**
 * Swagger CSS 커스터마이징
 */
export const SWAGGER_CUSTOM_CSS = `
  .swagger-ui .topbar { display: none; }
  .swagger-ui .info { margin: 20px 0; }
  .swagger-ui .info .title { color: #3b82f6; }
  .swagger-ui .info .description { margin: 20px 0; }
`;

/**
 * Swagger UI 옵션
 */
export const SWAGGER_UI_OPTIONS = {
  persistAuthorization: true,
  displayRequestDuration: true,
  docExpansion: 'none' as const,
  filter: true,
  showExtensions: true,
  showCommonExtensions: true,
  tryItOutEnabled: true,
};
