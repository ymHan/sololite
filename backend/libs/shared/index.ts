/**
 * 공유 라이브러리 모듈 내보내기
 * 
 * 모든 서비스에서 공통으로 사용할 수 있는 유틸리티, 가드, 데코레이터,
 * 서비스, 모듈 등을 내보냅니다.
 * 
 * @description
 * - 인증 관련: API 키 가드, 데코레이터, 서비스
 * - 유틸리티: 비밀번호 해시, 로거 등
 * - 엔티티: 기본 엔티티 클래스
 * - 모듈: 재사용 가능한 NestJS 모듈들
 * - 타입: 공통 인터페이스 및 타입 정의
 */

// Guards - 인증 및 권한 검증 가드
export * from './guards/api-key.guard';
export * from './guards/jwt-auth.guard';

// Services - 공통 서비스
export * from './services/api-key.service';
export * from './services/redis.service';
export * from './logger/winston-logger.service';

// Decorators - 메타데이터 데코레이터
export * from './decorators/api-key.decorator';
export * from './decorators/api-response.decorator';
export * from './decorators/current-user.decorator';
export * from './decorators/public.decorator';

// Modules - 재사용 가능한 NestJS 모듈
export * from './modules/api-key.module';
export * from './logger/logger.module';

// Entities - 기본 엔티티 클래스
export * from './entities/base.entity';

// Filters - 예외 처리 필터
export * from './filters/all-exceptions.filter';

// Interceptors - 인터셉터
export * from './interceptors/logging.interceptor';

// Utils - 유틸리티 함수들
export * from './utils/password.utils';
export * from './utils/request.utils';

// DTOs - 공통 DTO 클래스들
export * from './dto';

// Constants - 상수 정의
export * from './constants';

// Types and Interfaces - 공통 타입 정의
/**
 * API 키가 포함된 요청 인터페이스
 * 
 * @interface ApiKeyRequest
 * @extends Request
 */
export interface ApiKeyRequest extends Request {
  /** 검증된 API 키 정보 */
  apiKey?: any;
  /** 파트너 정보 */
  partner?: any;
  /** 소유자 타입 (PARTNER, SYSTEM, SERVICE 등) */
  ownerType?: string;
  /** 소유자 ID */
  ownerId?: string;
  /** API 키의 스코프 목록 */
  scopes?: string[];
}