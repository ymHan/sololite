import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  IsInt,
  IsNumber,
  Min,
  Max,
  IsDateString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

/**
 * 파트너 사용량 증가 DTO
 *
 * @description
 * - 파트너의 사용량을 증가시킬 때 사용하는 DTO
 * - 비디오 수, 스토리지, API 호출 수 등을 증가
 * - 유효성 검증 및 Swagger 문서화 지원
 */
export class IncrementPartnerUsageDto {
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
   * 비디오 수 증가량
   * @example 5
   */
  @ApiPropertyOptional({
    description: '비디오 수 증가량',
    example: 5,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsInt({ message: '비디오 수 증가량은 정수여야 합니다.' })
  @Min(0, { message: '비디오 수 증가량은 0 이상이어야 합니다.' })
  @Type(() => Number)
  video_count?: number = 0;

  /**
   * 스토리지 증가량 (GB)
   * @example 1024.50
   */
  @ApiPropertyOptional({
    description: '스토리지 증가량 (GB)',
    example: 1024.5,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsNumber({}, { message: '스토리지 증가량은 숫자여야 합니다.' })
  @Min(0, { message: '스토리지 증가량은 0 이상이어야 합니다.' })
  @Type(() => Number)
  storage_gb?: number = 0;

  /**
   * API 호출 수 증가량
   * @example 100
   */
  @ApiPropertyOptional({
    description: 'API 호출 수 증가량',
    example: 100,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsInt({ message: 'API 호출 수 증가량은 정수여야 합니다.' })
  @Min(0, { message: 'API 호출 수 증가량은 0 이상이어야 합니다.' })
  @Type(() => Number)
  api_calls_count?: number = 0;
}

/**
 * 파트너 사용량 조회 DTO
 *
 * @description
 * - 파트너의 사용량을 조회할 때 사용하는 DTO
 * - 특정 월의 사용량 조회 지원
 */
export class GetPartnerUsageDto {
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
   * 조회 월 (YYYY-MM-01 형식)
   * @example "2024-01-01"
   */
  @ApiPropertyOptional({
    description: '조회 월 (YYYY-MM-01 형식)',
    example: '2024-01-01',
    type: 'string',
    format: 'date',
  })
  @IsOptional()
  @IsDateString({}, { message: '조회 월은 유효한 날짜 형식이어야 합니다.' })
  month?: string;
}

/**
 * 파트너 사용량 감소 DTO
 *
 * @description
 * - 파트너의 사용량을 감소시킬 때 사용하는 DTO
 * - 비디오 수, 스토리지, API 호출 수 등을 감소
 * - 음수 방지를 위한 유효성 검증 포함
 */
export class DecrementPartnerUsageDto {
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
   * 비디오 수 감소량
   * @example 2
   */
  @ApiPropertyOptional({
    description: '비디오 수 감소량',
    example: 2,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsInt({ message: '비디오 수 감소량은 정수여야 합니다.' })
  @Min(0, { message: '비디오 수 감소량은 0 이상이어야 합니다.' })
  @Type(() => Number)
  video_count?: number = 0;

  /**
   * 스토리지 감소량 (GB)
   * @example 512.25
   */
  @ApiPropertyOptional({
    description: '스토리지 감소량 (GB)',
    example: 512.25,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsNumber({}, { message: '스토리지 감소량은 숫자여야 합니다.' })
  @Min(0, { message: '스토리지 감소량은 0 이상이어야 합니다.' })
  @Type(() => Number)
  storage_gb?: number = 0;

  /**
   * API 호출 수 감소량
   * @example 50
   */
  @ApiPropertyOptional({
    description: 'API 호출 수 감소량',
    example: 50,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsInt({ message: 'API 호출 수 감소량은 정수여야 합니다.' })
  @Min(0, { message: 'API 호출 수 감소량은 0 이상이어야 합니다.' })
  @Type(() => Number)
  api_calls_count?: number = 0;
}

/**
 * 파트너 사용량 응답 DTO
 *
 * @description
 * - 파트너 사용량 조회 응답에 사용하는 DTO
 * - 사용량 정보와 메타데이터 포함
 */
export class PartnerUsageResponseDto {
  /**
   * 사용량 고유 식별자
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  @ApiProperty({
    description: '사용량 고유 식별자',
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
   * 추적 월
   * @example "2024-01-01"
   */
  @ApiProperty({
    description: '추적 월',
    example: '2024-01-01',
  })
  month: Date;

  /**
   * 비디오 업로드 수
   * @example 150
   */
  @ApiProperty({
    description: '비디오 업로드 수',
    example: 150,
  })
  video_count: number;

  /**
   * 사용 스토리지 (GB)
   * @example 1024.50
   */
  @ApiProperty({
    description: '사용 스토리지 (GB)',
    example: 1024.5,
  })
  storage_gb: number;

  /**
   * API 호출 수
   * @example 5000
   */
  @ApiProperty({
    description: 'API 호출 수',
    example: 5000,
  })
  api_calls_count: number;

  /**
   * 생성 시각
   * @example "2024-01-01T00:00:00.000Z"
   */
  @ApiProperty({
    description: '생성 시각',
    example: '2024-01-01T00:00:00.000Z',
  })
  created_at: Date;

  /**
   * 수정 시각
   * @example "2024-01-01T00:00:00.000Z"
   */
  @ApiProperty({
    description: '수정 시각',
    example: '2024-01-01T00:00:00.000Z',
  })
  updated_at: Date;
}

/**
 * 파트너 사용량 목록 조회 DTO
 *
 * @description
 * - 파트너의 사용량 목록을 조회할 때 사용하는 DTO
 * - 페이지네이션 및 기간 필터링 지원
 */
export class ListPartnerUsageDto {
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
   * 시작 월 (YYYY-MM-01 형식)
   * @example "2024-01-01"
   */
  @ApiPropertyOptional({
    description: '시작 월 (YYYY-MM-01 형식)',
    example: '2024-01-01',
    type: 'string',
    format: 'date',
  })
  @IsOptional()
  @IsDateString({}, { message: '시작 월은 유효한 날짜 형식이어야 합니다.' })
  from_month?: string;

  /**
   * 종료 월 (YYYY-MM-01 형식)
   * @example "2024-12-01"
   */
  @ApiPropertyOptional({
    description: '종료 월 (YYYY-MM-01 형식)',
    example: '2024-12-01',
    type: 'string',
    format: 'date',
  })
  @IsOptional()
  @IsDateString({}, { message: '종료 월은 유효한 날짜 형식이어야 합니다.' })
  to_month?: string;
}
