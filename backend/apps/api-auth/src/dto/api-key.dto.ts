import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

/**
 * API 키 관련 DTO 모음
 * 
 * API 키 관리를 위한 데이터 전송 객체들을 정의합니다.
 * class-validator를 사용하여 입력 유효성 검증을 수행합니다.
 */

/**
 * API 키 생성 요청 DTO
 */
export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  partnerId: string;

  @IsString()
  @IsOptional()
  description?: string;
}

/**
 * API 키 검증 요청 DTO
 */
export class ValidateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  apiKey: string;
}

/**
 * API 키 무효화 요청 DTO
 */
export class RevokeApiKeyDto {
  @IsString()
  @IsNotEmpty()
  apiKeyId: string;
}
