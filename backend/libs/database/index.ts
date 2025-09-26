/**
 * 데이터베이스 모듈 내보내기
 * 
 * 각 서비스별 데이터베이스 연결 설정과 리포지토리를 내보냅니다.
 * 읽기/쓰기 분리를 통한 성능 최적화와 서비스별 데이터 격리를 제공합니다.
 * 
 * @description
 * - 서비스별 데이터베이스 모듈: 각 마이크로서비스의 전용 데이터베이스 연결
 * - 읽기/쓰기 분리: 성능 최적화를 위한 마스터/슬레이브 구성
 * - 리포지토리 패턴: 데이터 접근 계층 추상화
 * - 마이그레이션 관리: 데이터베이스 스키마 버전 관리
 */

// Database module exports - 서비스별 데이터베이스 모듈
export * from './database.module';
export * from './auth-database.module';
export * from './saga-database.module';
export * from './partner-database.module';
export * from './admin-database.module';
export * from './bullmq-database.module';
export * from './camera-database.module';
export * from './wza-monitor-database.module';
export * from './file-upload-database.module';

// Repositories - 데이터 접근 계층
export * from './repositories';
