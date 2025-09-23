import { SetMetadata } from '@nestjs/common';
import { OwnerType } from '../../entities/auth-service/api-key.entity';
import { ApiKeyMetadata } from '../guards/api-key.guard';

/**
 * API 키 인증 데코레이터
 * @param metadata - API 키 메타데이터
 * @returns 메타데이터 데코레이터
 */
export const ApiKey = (metadata: ApiKeyMetadata = {}) => SetMetadata('apiKey', metadata);

/**
 * API 키가 필수인 엔드포인트용 데코레이터
 * @param scopes - 필요한 스코프 목록
 * @param ownerTypes - 허용된 소유자 타입 목록
 * @returns 메타데이터 데코레이터
 */
export const RequireApiKey = (
  scopes: string[] = [],
  ownerTypes?: OwnerType[],
) => ApiKey({ required: true, scopes, ownerTypes });

/**
 * 파트너 전용 API 키 데코레이터
 * @param scopes - 필요한 스코프 목록
 * @returns 메타데이터 데코레이터
 */
export const RequirePartnerApiKey = (scopes: string[] = []) =>
  RequireApiKey(scopes, [OwnerType.PARTNER]);

/**
 * 시스템 전용 API 키 데코레이터
 * @param scopes - 필요한 스코프 목록
 * @returns 메타데이터 데코레이터
 */
export const RequireSystemApiKey = (scopes: string[] = []) =>
  RequireApiKey(scopes, [OwnerType.SYSTEM]);

/**
 * 서비스 간 통신용 API 키 데코레이터
 * @param scopes - 필요한 스코프 목록
 * @returns 메타데이터 데코레이터
 */
export const RequireServiceApiKey = (scopes: string[] = []) =>
  RequireApiKey(scopes, [OwnerType.SERVICE]);

/**
 * 선택적 API 키 데코레이터 (API 키가 있으면 검증, 없으면 통과)
 * @param scopes - 필요한 스코프 목록
 * @param ownerTypes - 허용된 소유자 타입 목록
 * @returns 메타데이터 데코레이터
 */
export const OptionalApiKey = (
  scopes: string[] = [],
  ownerTypes?: OwnerType[],
) => ApiKey({ required: false, scopes, ownerTypes });
