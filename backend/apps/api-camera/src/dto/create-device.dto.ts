import {
  IsString,
  IsUUID,
  IsEnum,
  IsOptional,
  IsNumber,
  IsArray,
  IsObject,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CameraStatus } from './camera.dto';

/**
 * 카메라 디바이스 생성 DTO
 *
 * DB 스키마와 정확히 매핑되는 필드들을 정의합니다.
 * devices 테이블의 필수 필드를 모두 포함합니다.
 */
export class CreateDeviceDto {
  /**
   * 파트너 ID (필수)
   *
   * @type {string}
   * @format uuid
   * @example "8730421c-c728-4b11-b513-2818c428a919"
   */
  @ApiProperty({
    description: '파트너 ID',
    format: 'uuid',
    example: '8730421c-c728-4b11-b513-2818c428a919',
  })
  @IsUUID()
  @IsNotEmpty()
  partnerId: string;

  /**
   * 카메라 모델 ID (필수)
   *
   * @type {string}
   * @format uuid
   * @example "123e4567-e89b-12d3-a456-426614174000"
   */
  @ApiProperty({
    description: '카메라 모델 ID',
    format: 'uuid',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  modelId: string;

  /**
   * 카메라 고유 키 (필수, UNIQUE)
   *
   * @type {string}
   * @example "CAM-SKYLIFE-001"
   */
  @ApiProperty({
    description: '카메라 고유 키 (UNIQUE)',
    example: 'CAM-SKYLIFE-001',
  })
  @IsString()
  @IsNotEmpty()
  cameraKey: string;

  /**
   * 디바이스 이름 (필수)
   *
   * @type {string}
   * @example "1층 로비 카메라"
   */
  @ApiProperty({
    description: '디바이스 이름',
    example: '1층 로비 카메라',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  /**
   * 디바이스 상태 (필수)
   *
   * @type {CameraStatus}
   * @default 'provisioned'
   */
  @ApiProperty({
    description: '디바이스 상태',
    enum: CameraStatus,
    default: CameraStatus.PROVISIONED,
    example: 'provisioned',
  })
  @IsEnum(CameraStatus)
  status: CameraStatus;

  /**
   * 카메라 접속 사용자명 (선택)
   *
   * @type {string}
   * @example "admin"
   */
  @ApiPropertyOptional({
    description: '카메라 접속 사용자명',
    example: 'admin',
  })
  @IsString()
  @IsOptional()
  credentialUsername?: string;

  /**
   * 카메라 접속 비밀번호 (선택)
   *
   * @type {string}
   * @example "password123"
   */
  @ApiPropertyOptional({
    description: '카메라 접속 비밀번호',
    example: 'password123',
  })
  @IsString()
  @IsOptional()
  credentialPassword?: string;

  /**
   * 설치 위치 라벨 (선택)
   *
   * @type {string}
   * @example "A동 1층 로비"
   */
  @ApiPropertyOptional({
    description: '설치 위치',
    example: 'A동 1층 로비',
  })
  @IsString()
  @IsOptional()
  locationLabel?: string;

  /**
   * 위도 (선택)
   *
   * @type {number}
   * @example 37.566535
   */
  @ApiPropertyOptional({
    description: '위도 (GPS 좌표)',
    example: 37.566535,
  })
  @IsNumber()
  @IsOptional()
  latitude?: number;

  /**
   * 경도 (선택)
   *
   * @type {number}
   * @example 126.977969
   */
  @ApiPropertyOptional({
    description: '경도 (GPS 좌표)',
    example: 126.977969,
  })
  @IsNumber()
  @IsOptional()
  longitude?: number;

  /**
   * 설치 높이 (미터) (선택)
   *
   * @type {number}
   * @example 2.5
   */
  @ApiPropertyOptional({
    description: '설치 높이 (미터)',
    example: 2.5,
  })
  @IsNumber()
  @IsOptional()
  installHeightM?: number;

  /**
   * 카메라 방향 (도) (선택)
   *
   * @type {number}
   * @example 90.0
   */
  @ApiPropertyOptional({
    description: '카메라 방향 (0-360도)',
    example: 90.0,
  })
  @IsNumber()
  @IsOptional()
  orientationDeg?: number;

  /**
   * 태그 목록 (선택)
   *
   * @type {string[]}
   * @example ["로비", "입구", "CCTV"]
   */
  @ApiPropertyOptional({
    description: '태그 목록',
    type: [String],
    example: ['로비', '입구', 'CCTV'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  /**
   * 메타데이터 (선택)
   *
   * @type {Record<string, unknown>}
   * @example { "floor": "1F", "zone": "A" }
   */
  @ApiPropertyOptional({
    description: '메타데이터 (JSON)',
    example: { floor: '1F', zone: 'A' },
  })
  @IsObject()
  @IsOptional()
  meta?: Record<string, unknown>;
}
