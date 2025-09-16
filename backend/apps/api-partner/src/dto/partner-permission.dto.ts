import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  IsBoolean,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * 파트너 권한 설정 DTO
 *
 * @description
 * - 파트너별 권한을 설정할 때 사용하는 DTO
 * - 권한 키 기반으로 허용/차단 여부를 설정
 * - 유효성 검증 및 Swagger 문서화 지원
 */
export class SetPartnerPermissionDto {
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
   * 권한 키
   * @example "video.upload", "clip.create", "api.unlimited", "admin.access"
   */
  @ApiProperty({
    description: '권한 키',
    example: 'video.upload',
    minLength: 1,
    maxLength: 100,
  })
  @IsString({ message: '권한 키는 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '권한 키는 필수입니다.' })
  @MinLength(1, { message: '권한 키는 최소 1자 이상이어야 합니다.' })
  @MaxLength(100, { message: '권한 키는 최대 100자까지 가능합니다.' })
  @Transform(({ value }) => value?.trim())
  permission_key: string;

  /**
   * 권한 부여 여부 (TRUE=허용, FALSE=차단)
   * @example true
   */
  @ApiProperty({
    description: '권한 부여 여부 (TRUE=허용, FALSE=차단)',
    example: true,
  })
  @IsBoolean({ message: '권한 부여 여부는 불린 값이어야 합니다.' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  is_granted: boolean;
}

/**
 * 파트너 권한 조회 DTO
 *
 * @description
 * - 파트너의 권한 목록을 조회할 때 사용하는 DTO
 * - 특정 파트너의 모든 권한을 조회
 */
export class GetPartnerPermissionsDto {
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
 * 파트너 권한 삭제 DTO
 *
 * @description
 * - 파트너의 특정 권한을 삭제할 때 사용하는 DTO
 * - Soft Delete 방식으로 실제 삭제는 하지 않음
 */
export class DeletePartnerPermissionDto {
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
   * 권한 키
   * @example "video.upload"
   */
  @ApiProperty({
    description: '권한 키',
    example: 'video.upload',
  })
  @IsString({ message: '권한 키는 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '권한 키는 필수입니다.' })
  @Transform(({ value }) => value?.trim())
  permission_key: string;
}

/**
 * 파트너 권한 응답 DTO
 *
 * @description
 * - 파트너 권한 조회 응답에 사용하는 DTO
 * - 권한 정보와 메타데이터 포함
 */
export class PartnerPermissionResponseDto {
  /**
   * 권한 고유 식별자
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  @ApiProperty({
    description: '권한 고유 식별자',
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
   * 권한 키
   * @example "video.upload"
   */
  @ApiProperty({
    description: '권한 키',
    example: 'video.upload',
  })
  permission_key: string;

  /**
   * 권한 부여 여부
   * @example true
   */
  @ApiProperty({
    description: '권한 부여 여부',
    example: true,
  })
  is_granted: boolean;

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
 * 권한 키 검증 DTO
 *
 * @description
 * - 특정 권한 키가 유효한지 검증할 때 사용하는 DTO
 * - 권한 키 패턴 검증 지원
 */
export class ValidatePermissionKeyDto {
  /**
   * 권한 키
   * @example "video.upload"
   */
  @ApiProperty({
    description: '권한 키',
    example: 'video.upload',
  })
  @IsString({ message: '권한 키는 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '권한 키는 필수입니다.' })
  @Transform(({ value }) => value?.trim())
  permission_key: string;
}

/**
 * 권한 키 목록 DTO
 *
 * @description
 * - 여러 권한 키를 한 번에 처리할 때 사용하는 DTO
 * - 권한 키 배열과 기본 부여 여부 포함
 */
export class SetMultiplePermissionsDto {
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
   * 권한 키 목록
   * @example ["video.upload", "clip.create", "api.unlimited"]
   */
  @ApiProperty({
    description: '권한 키 목록',
    example: ['video.upload', 'clip.create', 'api.unlimited'],
    type: [String],
  })
  @IsString({ each: true, message: '권한 키는 문자열이어야 합니다.' })
  @IsNotEmpty({ message: '권한 키 목록은 필수입니다.' })
  permission_keys: string[];

  /**
   * 기본 권한 부여 여부
   * @example true
   */
  @ApiPropertyOptional({
    description: '기본 권한 부여 여부 (모든 권한에 적용)',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean({ message: '기본 권한 부여 여부는 불린 값이어야 합니다.' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  default_granted?: boolean = true;
}
