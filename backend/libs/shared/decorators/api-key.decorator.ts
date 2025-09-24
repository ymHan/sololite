import { SetMetadata } from '@nestjs/common';
import { OwnerType } from '../../entities/auth-service/api-key.entity';
import { ApiKeyMetadata } from '../guards/api-key.guard';

/**
 * API 키 인증 데코레이터
 * 
 * 컨트롤러나 메서드에 API 키 인증 메타데이터를 설정합니다.
 * ApiKeyGuard와 함께 사용하여 엔드포인트별 인증 정책을 정의합니다.
 * 
 * @param metadata API 키 메타데이터 설정
 * @returns 메타데이터 데코레이터 함수
 * 
 * @example
 * ```typescript
 * @Controller('api')
 * @UseGuards(ApiKeyGuard)
 * export class ApiController {
 *   @Get('data')
 *   @ApiKey({ required: true, scopes: ['read'] })
 *   getData() { ... }
 * }
 * ```
 */
export const ApiKey = (metadata: ApiKeyMetadata = {}) => SetMetadata('apiKey', metadata);

/**
 * API 키가 필수인 엔드포인트용 데코레이터
 * 
 * 해당 엔드포인트에 접근하기 위해 반드시 유효한 API 키가 필요합니다.
 * 지정된 스코프와 소유자 타입에 대한 권한도 검증합니다.
 * 
 * @param scopes 필요한 스코프 목록
 * @param ownerTypes 허용된 소유자 타입 목록
 * @returns 메타데이터 데코레이터 함수
 * 
 * @example
 * ```typescript
 * @Post('create')
 * @RequireApiKey(['write'], [OwnerType.PARTNER])
 * createResource() { ... }
 * ```
 */
export const RequireApiKey = (
  scopes: string[] = [],
  ownerTypes?: OwnerType[],
) => ApiKey({ required: true, scopes, ownerTypes });

/**
 * 파트너 전용 API 키 데코레이터
 * 
 * 파트너 조직의 API 키만 허용하는 엔드포인트용 데코레이터입니다.
 * 파트너 관련 기능에 접근할 때 사용합니다.
 * 
 * @param scopes 필요한 스코프 목록
 * @returns 메타데이터 데코레이터 함수
 * 
 * @example
 * ```typescript
 * @Get('partner-data')
 * @RequirePartnerApiKey(['read'])
 * getPartnerData() { ... }
 * ```
 */
export const RequirePartnerApiKey = (scopes: string[] = []) =>
  RequireApiKey(scopes, [OwnerType.PARTNER]);

/**
 * 시스템 전용 API 키 데코레이터
 * 
 * 시스템 레벨의 API 키만 허용하는 엔드포인트용 데코레이터입니다.
 * 관리자나 시스템 내부 기능에 접근할 때 사용합니다.
 * 
 * @param scopes 필요한 스코프 목록
 * @returns 메타데이터 데코레이터 함수
 * 
 * @example
 * ```typescript
 * @Post('system-config')
 * @RequireSystemApiKey(['admin'])
 * updateSystemConfig() { ... }
 * ```
 */
export const RequireSystemApiKey = (scopes: string[] = []) =>
  RequireApiKey(scopes, [OwnerType.SYSTEM]);

/**
 * 서비스 간 통신용 API 키 데코레이터
 * 
 * 마이크로서비스 간 통신에 사용되는 API 키만 허용하는 데코레이터입니다.
 * 서비스 간의 내부 API 호출에 사용합니다.
 * 
 * @param scopes 필요한 스코프 목록
 * @returns 메타데이터 데코레이터 함수
 * 
 * @example
 * ```typescript
 * @Post('internal-sync')
 * @RequireServiceApiKey(['sync'])
 * syncData() { ... }
 * ```
 */
export const RequireServiceApiKey = (scopes: string[] = []) =>
  RequireApiKey(scopes, [OwnerType.SERVICE]);

/**
 * 선택적 API 키 데코레이터
 * 
 * API 키가 제공되면 검증하지만, 없어도 접근을 허용하는 데코레이터입니다.
 * 공개 API와 인증된 API를 모두 지원하는 엔드포인트에 사용합니다.
 * 
 * @param scopes 필요한 스코프 목록 (API 키가 제공된 경우)
 * @param ownerTypes 허용된 소유자 타입 목록 (API 키가 제공된 경우)
 * @returns 메타데이터 데코레이터 함수
 * 
 * @example
 * ```typescript
 * @Get('public-data')
 * @OptionalApiKey(['read'])
 * getPublicData() { ... }
 * // API 키가 있으면 추가 데이터 제공, 없으면 기본 데이터 제공
 * ```
 */
export const OptionalApiKey = (
  scopes: string[] = [],
  ownerTypes?: OwnerType[],
) => ApiKey({ required: false, scopes, ownerTypes });
