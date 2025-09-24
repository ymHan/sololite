/**
 * 공유 서비스 모듈 진입점
 * 
 * 여러 모듈에서 공통으로 사용되는 서비스들을 통합하여 내보내는 파일입니다.
 * 
 * 포함된 서비스:
 * - RedisService: Redis 데이터베이스 연동 서비스
 * 
 * @file services/index.ts
 */

// 공유 서비스들 내보내기
export * from './redis.service';
