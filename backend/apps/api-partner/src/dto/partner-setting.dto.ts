import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsObject,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * 파트너 설정 생성/수정 DTO
 *
 * @description
 * - 파트너별 설정값을 생성하거나 수정할 때 사용하는 DTO
 * - JSON 형태로 유연한 데이터 저장 지원
 * - 유효성 검증 및 Swagger 문서화 지원
 */
export class SetPartnerSettingDto {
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
   * 설정 키
   * @example "max_video_duration_minutes", "allowed_formats", "auto_thumbnail_generation"
   */
  @ApiProperty({
    description: '설정 키',
    example: 'max_video_duration_minutes',
    minLength: 1,
    maxLength: 100,
  })
  @IsString({ message: '설정 키는 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '설정 키는 필수입니다.' })
  @MinLength(1, { message: '설정 키는 최소 1자 이상이어야 합니다.' })
  @MaxLength(100, { message: '설정 키는 최대 100자까지 가능합니다.' })
  @Transform(({ value }) => value?.trim())
  setting_key: string;

  /**
   * 설정 값 (JSON 형태)
   * @example '{"formats": ["mp4", "webm"], "maxSize": 1024}', "120", "true"
   */
  @ApiProperty({
    description: '설정 값 (JSON 형태 또는 문자열)',
    example: '{"formats": ["mp4", "webm"], "maxSize": 1024}',
  })
  @IsNotEmpty({ message: '설정 값은 필수입니다.' })
  @Transform(({ value }) => {
    // 문자열인 경우 JSON 파싱 시도
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value; // JSON이 아니면 그대로 반환
      }
    }
    return value;
  })
  setting_value: any;
}

/**
 * 파트너 설정 조회 DTO
 *
 * @description
 * - 파트너의 설정 목록을 조회할 때 사용하는 DTO
 * - 특정 파트너의 모든 설정을 조회
 */
export class GetPartnerSettingsDto {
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
}

/**
 * 파트너 설정 삭제 DTO
 *
 * @description
 * - 파트너의 특정 설정을 삭제할 때 사용하는 DTO
 * - Soft Delete 방식으로 실제 삭제는 하지 않음
 */
export class DeletePartnerSettingDto {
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
   * 설정 키
   * @example "max_video_duration_minutes"
   */
  @ApiProperty({
    description: '설정 키',
    example: 'max_video_duration_minutes',
  })
  @IsString({ message: '설정 키는 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '설정 키는 필수입니다.' })
  @Transform(({ value }) => value?.trim())
  setting_key: string;
}

/**
 * 파트너 설정 응답 DTO
 *
 * @description
 * - 파트너 설정 조회 응답에 사용하는 DTO
 * - 설정 정보와 메타데이터 포함
 */
export class PartnerSettingResponseDto {
  /**
   * 설정 고유 식별자
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  @ApiProperty({
    description: '설정 고유 식별자',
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
   * 설정 키
   * @example "max_video_duration_minutes"
   */
  @ApiProperty({
    description: '설정 키',
    example: 'max_video_duration_minutes',
  })
  setting_key: string;

  /**
   * 설정 값
   * @example '{"formats": ["mp4", "webm"], "maxSize": 1024}'
   */
  @ApiProperty({
    description: '설정 값',
    example: '{"formats": ["mp4", "webm"], "maxSize": 1024}',
  })
  setting_value: any;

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
