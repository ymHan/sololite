/**
 * Solo Lite - 공통 라이브러리 메인 내보내기
 * 
 * 모든 서비스에서 공통으로 사용하는 라이브러리들을 통합하여 내보냅니다.
 * 마이크로서비스 아키텍처에서 코드 재사용성과 일관성을 보장합니다.
 * 
 * @description
 * - 공유 유틸리티: 모든 서비스에서 사용하는 공통 기능
 * - 설정 관리: 환경별 설정 및 데이터베이스 연결 설정
 * - 데이터베이스: 서비스별 데이터베이스 모듈 및 엔티티
 * - 인증: API 키 기반 인증 시스템
 * - gRPC: 마이크로서비스 간 통신을 위한 gRPC 클라이언트/서버
 * - Saga 패턴: 분산 트랜잭션 관리
 * - 엔티티: 데이터베이스 엔티티 정의
 * - 프로토콜 버퍼: gRPC 서비스 정의
 * - 생성된 파일: protobuf에서 생성된 TypeScript 코드
 * 
 * @example
 * ```typescript
 * import { 
 *   GrpcClientService, 
 *   ApiKeyGuard, 
 *   RequireApiKey,
 *   BaseEntity 
 * } from '@libs';
 * ```
 */

// Shared utilities and common functionality - 공유 유틸리티 및 공통 기능
export * from './shared';

// Configuration - 설정 관리
export * from './config';

// Database - 데이터베이스 관련 모듈
export * from './database';

// Authentication - 인증 관련 모듈
export * from './auth';

// gRPC - 마이크로서비스 간 통신
export * from './grpc';

// Saga Pattern - 분산 트랜잭션 관리
export * from './saga';

// Entities - 데이터베이스 엔티티
export * from './entities';

// Protocol Buffers - gRPC 서비스 정의
export * from './proto';

// Generated files - protobuf에서 생성된 TypeScript 코드
export * from './generated';
