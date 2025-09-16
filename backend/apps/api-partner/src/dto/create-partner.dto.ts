import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsUUID,
  MinLength,
  MaxLength,
  IsNotEmpty,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * 파트너 생성 DTO
 *
 * @description
 * - 새로운 파트너를 생성할 때 사용하는 DTO
 * - 필수 필드와 선택적 필드를 포함
 * - 유효성 검증 및 Swagger 문서화 지원
 */
export class CreatePartnerDto {
  /**
   * 파트너명 (기관/회사명)
   * @example "축구클럽 A", "방송사 B", "교육기관 C"
   */
  @ApiProperty({
    description: '파트너명 (기관/회사명)',
    example: '축구클럽 A',
    minLength: 2,
    maxLength: 255,
  })
  @IsString({ message: '파트너명은 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '파트너명은 필수입니다.' })
  @MinLength(2, { message: '파트너명은 최소 2자 이상이어야 합니다.' })
  @MaxLength(255, { message: '파트너명은 최대 255자까지 가능합니다.' })
  @Transform(({ value }) => value?.trim())
  name: string;

  /**
   * API Key 만료 시각 (선택사항)
   * @example "2024-12-31T23:59:59.000Z"
   */
  @ApiPropertyOptional({
    description: 'API Key 만료 시각 (ISO 8601 형식)',
    example: '2024-12-31T23:59:59.000Z',
    type: 'string',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString({}, { message: 'API Key 만료 시각은 유효한 날짜 형식이어야 합니다.' })
  api_key_expires_at?: string;

  /**
   * 활성 여부 (기본값: true)
   * @example true
   */
  @ApiPropertyOptional({
    description: '활성 여부 (TRUE=사용 가능, FALSE=비활성화)',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean({ message: '활성 여부는 불린 값이어야 합니다.' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  is_active?: boolean = true;

  /**
   * 생성자 ID (user/admin UUID)
   * @example "550e8400-e29b-41d4-a716-446655440001"
   */
  @ApiProperty({
    description: '생성자 ID (user/admin UUID)',
    example: '550e8400-e29b-41d4-a716-446655440001',
    format: 'uuid',
  })
  @IsString({ message: '생성자 ID는 문자열이어야 합니다.' })
  @IsUUID(4, { message: '생성자 ID는 유효한 UUID 형식이어야 합니다.' })
  @IsNotEmpty({ message: '생성자 ID는 필수입니다.' })
  created_by: string;
}

/**
 * 파트너 수정 DTO
 *
 * @description
 * - 기존 파트너 정보를 수정할 때 사용하는 DTO
 * - 모든 필드가 선택적 (Partial Update)
 * - 유효성 검증 및 Swagger 문서화 지원
 */
export class UpdatePartnerDto {
  /**
   * 파트너명 (기관/회사명)
   * @example "축구클럽 A (수정됨)"
   */
  @ApiPropertyOptional({
    description: '파트너명 (기관/회사명)',
    example: '축구클럽 A (수정됨)',
    minLength: 2,
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: '파트너명은 문자열이어야 합니다.' })
  @MinLength(2, { message: '파트너명은 최소 2자 이상이어야 합니다.' })
  @MaxLength(255, { message: '파트너명은 최대 255자까지 가능합니다.' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  /**
   * API Key 만료 시각 (선택사항)
   * @example "2024-12-31T23:59:59.000Z"
   */
  @ApiPropertyOptional({
    description: 'API Key 만료 시각 (ISO 8601 형식)',
    example: '2024-12-31T23:59:59.000Z',
    type: 'string',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString({}, { message: 'API Key 만료 시각은 유효한 날짜 형식이어야 합니다.' })
  api_key_expires_at?: string;

  /**
   * 활성 여부
   * @example true
   */
  @ApiPropertyOptional({
    description: '활성 여부 (TRUE=사용 가능, FALSE=비활성화)',
    example: true,
  })
  @IsOptional()
  @IsBoolean({ message: '활성 여부는 불린 값이어야 합니다.' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  is_active?: boolean;

  /**
   * 수정자 ID (user/admin UUID)
   * @example "550e8400-e29b-41d4-a716-446655440002"
   */
  @ApiProperty({
    description: '수정자 ID (user/admin UUID)',
    example: '550e8400-e29b-41d4-a716-446655440002',
    format: 'uuid',
  })
  @IsString({ message: '수정자 ID는 문자열이어야 합니다.' })
  @IsUUID(4, { message: '수정자 ID는 유효한 UUID 형식이어야 합니다.' })
  @IsNotEmpty({ message: '수정자 ID는 필수입니다.' })
  updated_by: string;
}

/**
 * 파트너 삭제 DTO
 *
 * @description
 * - 파트너를 삭제할 때 사용하는 DTO
 * - Soft Delete 방식으로 실제 삭제는 하지 않음
 * - 삭제자 정보를 기록
 */
export class DeletePartnerDto {
  /**
   * 삭제자 ID (user/admin UUID)
   * @example "550e8400-e29b-41d4-a716-446655440003"
   */
  @ApiProperty({
    description: '삭제자 ID (user/admin UUID)',
    example: '550e8400-e29b-41d4-a716-446655440003',
    format: 'uuid',
  })
  @IsString({ message: '삭제자 ID는 문자열이어야 합니다.' })
  @IsUUID(4, { message: '삭제자 ID는 유효한 UUID 형식이어야 합니다.' })
  @IsNotEmpty({ message: '삭제자 ID는 필수입니다.' })
  deleted_by: string;
}

/**
 * 파트너 조회 DTO
 *
 * @description
 * - 파트너 목록을 조회할 때 사용하는 DTO
 * - 페이지네이션, 검색, 필터링 지원
 */
export class ListPartnersDto {
  /**
   * 페이지 번호 (기본값: 1)
   * @example 1
   */
  @ApiPropertyOptional({
    description: '페이지 번호',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  page?: number = 1;

  /**
   * 페이지당 항목 수 (기본값: 20)
   * @example 20
   */
  @ApiPropertyOptional({
    description: '페이지당 항목 수',
    example: 20,
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  limit?: number = 20;

  /**
   * 검색어 (파트너명)
   * @example "축구클럽"
   */
  @ApiPropertyOptional({
    description: '검색어 (파트너명)',
    example: '축구클럽',
  })
  @IsOptional()
  @IsString({ message: '검색어는 문자열이어야 합니다.' })
  @Transform(({ value }) => value?.trim())
  search?: string;

  /**
   * 활성 상태 필터
   * @example true
   */
  @ApiPropertyOptional({
    description: '활성 상태 필터',
    example: true,
  })
  @IsOptional()
  @IsBoolean({ message: '활성 상태 필터는 불린 값이어야 합니다.' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  is_active?: boolean;

  /**
   * 정렬 기준 (기본값: created_at)
   * @example "created_at", "name", "updated_at"
   */
  @ApiPropertyOptional({
    description: '정렬 기준',
    example: 'created_at',
    enum: ['created_at', 'name', 'updated_at', 'api_key_expires_at'],
    default: 'created_at',
  })
  @IsOptional()
  @IsString({ message: '정렬 기준은 문자열이어야 합니다.' })
  sort_by?: string = 'created_at';

  /**
   * 정렬 순서 (기본값: desc)
   * @example "desc", "asc"
   */
  @ApiPropertyOptional({
    description: '정렬 순서',
    example: 'desc',
    enum: ['asc', 'desc'],
    default: 'desc',
  })
  @IsOptional()
  @IsString({ message: '정렬 순서는 문자열이어야 합니다.' })
  sort_order?: 'asc' | 'desc' = 'desc';
}
