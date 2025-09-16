import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  IsInt,
  Min,
  Max,
  IsDateString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

/**
 * 파트너 감사 로그 조회 DTO
 *
 * @description
 * - 파트너의 감사 로그를 조회할 때 사용하는 DTO
 * - 페이지네이션, 작업 유형 필터링, 기간 필터링 지원
 * - 유효성 검증 및 Swagger 문서화 지원
 */
export class GetPartnerAuditLogsDto {
  /**
   * 파트너 ID
   * @example "550e8400-e29b-41d4-a716-446655440001"
   */
  @ApiProperty({
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
    format: 'uuid',
  })
  @IsString({ message: '파트너 ID는 문자열이어야 합니다.' })
  @IsUUID(4, { message: '파트너 ID는 유효한 UUID 형식이어야 합니다.' })
  @IsNotEmpty({ message: '파트너 ID는 필수입니다.' })
  partner_id: string;

  /**
   * 페이지 번호
   * @example 1
   */
  @ApiPropertyOptional({
    description: '페이지 번호',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @IsInt({ message: '페이지 번호는 정수여야 합니다.' })
  @Min(1, { message: '페이지 번호는 1 이상이어야 합니다.' })
  @Type(() => Number)
  page?: number = 1;

  /**
   * 페이지당 항목 수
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
  @IsInt({ message: '페이지당 항목 수는 정수여야 합니다.' })
  @Min(1, { message: '페이지당 항목 수는 1 이상이어야 합니다.' })
  @Max(100, { message: '페이지당 항목 수는 100 이하여야 합니다.' })
  @Type(() => Number)
  limit?: number = 20;

  /**
   * 작업 유형 필터
   * @example "created", "updated", "deleted", "api_key_rotated"
   */
  @ApiPropertyOptional({
    description: '작업 유형 필터',
    example: 'created',
    enum: [
      'created',
      'updated',
      'deleted',
      'api_key_rotated',
      'permission_changed',
      'setting_changed',
    ],
  })
  @IsOptional()
  @IsString({ message: '작업 유형은 문자열이어야 합니다.' })
  @Transform(({ value }) => value?.trim())
  action?: string;

  /**
   * 시작 날짜
   * @example "2024-01-01T00:00:00.000Z"
   */
  @ApiPropertyOptional({
    description: '시작 날짜 (ISO 8601 형식)',
    example: '2024-01-01T00:00:00.000Z',
    type: 'string',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString({}, { message: '시작 날짜는 유효한 날짜 형식이어야 합니다.' })
  from_date?: string;

  /**
   * 종료 날짜
   * @example "2024-12-31T23:59:59.000Z"
   */
  @ApiPropertyOptional({
    description: '종료 날짜 (ISO 8601 형식)',
    example: '2024-12-31T23:59:59.000Z',
    type: 'string',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString({}, { message: '종료 날짜는 유효한 날짜 형식이어야 합니다.' })
  to_date?: string;
}

/**
 * 파트너 감사 로그 응답 DTO
 *
 * @description
 * - 파트너 감사 로그 조회 응답에 사용하는 DTO
 * - 감사 로그 정보와 메타데이터 포함
 */
export class PartnerAuditLogResponseDto {
  /**
   * 감사 로그 고유 식별자
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  @ApiProperty({
    description: '감사 로그 고유 식별자',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  /**
   * 파트너 ID
   * @example "550e8400-e29b-41d4-a716-446655440001"
   */
  @ApiProperty({
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  partner_id: string;

  /**
   * 수행된 작업
   * @example "created"
   */
  @ApiProperty({
    description: '수행된 작업',
    example: 'created',
  })
  action: string;

  /**
   * 작업 수행자 ID
   * @example "550e8400-e29b-41d4-a716-446655440002"
   */
  @ApiProperty({
    description: '작업 수행자 ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  actor_id: string | null;

  /**
   * 변경 전 값들
   * @example '{"name": "Old Name", "is_active": true}'
   */
  @ApiProperty({
    description: '변경 전 값들',
    example: '{"name": "Old Name", "is_active": true}',
  })
  old_values: any;

  /**
   * 변경 후 값들
   * @example '{"name": "New Name", "is_active": false}'
   */
  @ApiProperty({
    description: '변경 후 값들',
    example: '{"name": "New Name", "is_active": false}',
  })
  new_values: any;

  /**
   * 작업 수행 IP 주소
   * @example "192.168.1.100"
   */
  @ApiProperty({
    description: '작업 수행 IP 주소',
    example: '192.168.1.100',
  })
  ip_address: string | null;

  /**
   * 사용자 에이전트 정보
   * @example "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
   */
  @ApiProperty({
    description: '사용자 에이전트 정보',
    example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  })
  user_agent: string | null;

  /**
   * 작업 수행 시각
   * @example "2024-01-01T00:00:00.000Z"
   */
  @ApiProperty({
    description: '작업 수행 시각',
    example: '2024-01-01T00:00:00.000Z',
  })
  created_at: Date;
}

/**
 * 감사 로그 생성 DTO
 *
 * @description
 * - 새로운 감사 로그를 생성할 때 사용하는 DTO
 * - 내부적으로 사용되며 외부 API에서는 직접 사용하지 않음
 */
export class CreateAuditLogDto {
  /**
   * 파트너 ID
   * @example "550e8400-e29b-41d4-a716-446655440001"
   */
  @ApiProperty({
    description: '파트너 ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
    format: 'uuid',
  })
  @IsString({ message: '파트너 ID는 문자열이어야 합니다.' })
  @IsUUID(4, { message: '파트너 ID는 유효한 UUID 형식이어야 합니다.' })
  @IsNotEmpty({ message: '파트너 ID는 필수입니다.' })
  partner_id: string;

  /**
   * 수행된 작업
   * @example "created"
   */
  @ApiProperty({
    description: '수행된 작업',
    example: 'created',
  })
  @IsString({ message: '작업은 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '작업은 필수입니다.' })
  @Transform(({ value }) => value?.trim())
  action: string;

  /**
   * 작업 수행자 ID
   * @example "550e8400-e29b-41d4-a716-446655440002"
   */
  @ApiPropertyOptional({
    description: '작업 수행자 ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
    format: 'uuid',
  })
  @IsOptional()
  @IsString({ message: '작업 수행자 ID는 문자열이어야 합니다.' })
  @IsUUID(4, { message: '작업 수행자 ID는 유효한 UUID 형식이어야 합니다.' })
  actor_id?: string;

  /**
   * 변경 전 값들
   * @example '{"name": "Old Name", "is_active": true}'
   */
  @ApiPropertyOptional({
    description: '변경 전 값들',
    example: '{"name": "Old Name", "is_active": true}',
  })
  @IsOptional()
  old_values?: any;

  /**
   * 변경 후 값들
   * @example '{"name": "New Name", "is_active": false}'
   */
  @ApiPropertyOptional({
    description: '변경 후 값들',
    example: '{"name": "New Name", "is_active": false}',
  })
  @IsOptional()
  new_values?: any;

  /**
   * 작업 수행 IP 주소
   * @example "192.168.1.100"
   */
  @ApiPropertyOptional({
    description: '작업 수행 IP 주소',
    example: '192.168.1.100',
  })
  @IsOptional()
  @IsString({ message: 'IP 주소는 문자열이어야 합니다.' })
  ip_address?: string;

  /**
   * 사용자 에이전트 정보
   * @example "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
   */
  @ApiPropertyOptional({
    description: '사용자 에이전트 정보',
    example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  })
  @IsOptional()
  @IsString({ message: '사용자 에이전트는 문자열이어야 합니다.' })
  user_agent?: string;
}

/**
 * 감사 로그 요약 DTO
 *
 * @description
 * - 감사 로그의 요약 정보를 반환할 때 사용하는 DTO
 * - 통계 및 분석용 데이터 포함
 */
export class AuditLogSummaryDto {
  /**
   * 총 감사 로그 수
   * @example 150
   */
  @ApiProperty({
    description: '총 감사 로그 수',
    example: 150,
  })
  total_count: number;

  /**
   * 작업 유형별 통계
   * @example {"created": 50, "updated": 80, "deleted": 20}
   */
  @ApiProperty({
    description: '작업 유형별 통계',
    example: { created: 50, updated: 80, deleted: 20 },
  })
  action_stats: Record<string, number>;

  /**
   * 최근 활동 시각
   * @example "2024-01-01T00:00:00.000Z"
   */
  @ApiProperty({
    description: '최근 활동 시각',
    example: '2024-01-01T00:00:00.000Z',
  })
  last_activity: Date | null;

  /**
   * 가장 활발한 사용자
   * @example "550e8400-e29b-41d4-a716-446655440002"
   */
  @ApiProperty({
    description: '가장 활발한 사용자 ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  most_active_user: string | null;
}
