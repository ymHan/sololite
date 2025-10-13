import {
  IsUUID,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsNumber,
  Min,
  IsUrl,
  IsBoolean,
  IsObject,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 펌웨어 생성 DTO
 */
export class CreateFirmwareDto {
  @ApiProperty({
    description: '모델 ID',
    example: '7eadc7c7-4333-4f4c-a970-4ad200276e26',
  })
  @IsUUID()
  @IsNotEmpty()
  modelId: string;

  @ApiProperty({
    description: '펌웨어 버전',
    example: '2.840.0000000.39.R',
  })
  @IsString()
  @IsNotEmpty()
  version: string;

  @ApiPropertyOptional({
    description: '빌드 번호',
    example: 'build-20240115',
  })
  @IsString()
  @IsOptional()
  buildNumber?: string;

  @ApiProperty({
    description: '릴리즈 날짜 (YYYY-MM-DD)',
    example: '2024-01-15',
  })
  @IsDateString()
  @IsNotEmpty()
  releaseDate: string;

  @ApiProperty({
    description: '파일 크기 (바이트)',
    example: 52428800,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  fileSizeBytes: number;

  @ApiPropertyOptional({
    description: 'MD5 체크섬',
    example: 'd41d8cd98f00b204e9800998ecf8427e',
  })
  @IsString()
  @IsOptional()
  checksumMd5?: string;

  @ApiPropertyOptional({
    description: 'SHA256 체크섬',
    example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  })
  @IsString()
  @IsOptional()
  checksumSha256?: string;

  @ApiPropertyOptional({
    description: '다운로드 URL',
    example: 'https://firmware.sololite.com/dahua/IPC-HFW4841T-ZAS/v2.840.39.R.bin',
  })
  @IsUrl()
  @IsOptional()
  downloadUrl?: string;

  @ApiPropertyOptional({
    description: '안정 버전 여부',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isStable?: boolean;

  @ApiPropertyOptional({
    description: '최신 버전 여부',
    example: true,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isLatest?: boolean;

  @ApiPropertyOptional({
    description: '릴리즈 노트',
    example: '- 보안 패치\n- 성능 개선\n- 버그 수정',
  })
  @IsString()
  @IsOptional()
  releaseNotes?: string;

  @ApiPropertyOptional({
    description: '호환성 매트릭스 (JSON)',
    example: {
      minHardwareVersion: '1.0',
      supportedModels: ['DH-IPC-HFW4841T-ZAS', 'DH-IPC-HFW4841R-ZAS'],
    },
  })
  @IsObject()
  @IsOptional()
  compatibilityMatrix?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: '설치 안내',
    example: '1. 카메라 재부팅\n2. 자동 설치\n3. 검증',
  })
  @IsString()
  @IsOptional()
  installationInstructions?: string;
}

/**
 * 펌웨어 업데이트 DTO
 */
export class UpdateFirmwareDto {
  @ApiPropertyOptional({
    description: '특정 펌웨어 ID로 업데이트',
    example: 'firmware-uuid',
  })
  @IsUUID()
  @IsOptional()
  firmwareId?: string;

  @ApiPropertyOptional({
    description: '특정 버전으로 업데이트',
    example: '2.840.0000000.39.R',
  })
  @IsString()
  @IsOptional()
  targetVersion?: string;

  @ApiPropertyOptional({
    description: '최신 버전으로 업데이트',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  updateToLatest?: boolean;

  @ApiPropertyOptional({
    description: '예약 업데이트 시간 (ISO 8601)',
    example: '2025-10-11T02:00:00Z',
  })
  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @ApiPropertyOptional({
    description: '강제 업데이트 (다운그레이드 허용)',
    example: false,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  force?: boolean;

  @ApiPropertyOptional({
    description: '업데이트 전 백업 생성',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  backupFirst?: boolean;

  @ApiPropertyOptional({
    description: '실패 시 자동 롤백',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  autoRollback?: boolean;
}

/**
 * 일괄 업데이트 DTO
 */
export class BatchUpdateDto {
  @ApiProperty({
    description: '업데이트할 디바이스 ID 목록',
    example: ['uuid1', 'uuid2', 'uuid3'],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  deviceIds: string[];

  @ApiProperty({
    description: '펌웨어 ID',
    example: 'firmware-uuid',
  })
  @IsUUID()
  @IsNotEmpty()
  firmwareId: string;

  @ApiPropertyOptional({
    description: '예약 시간 (ISO 8601)',
    example: '2025-10-11T02:00:00Z',
  })
  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @ApiPropertyOptional({
    description: '순차 업데이트 간격 (분)',
    example: 5,
    default: 0,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  staggerIntervalMinutes?: number;

  @ApiPropertyOptional({
    description: '업데이트 전 백업 생성',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  backupFirst?: boolean;

  @ApiPropertyOptional({
    description: '실패 시 자동 롤백',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  autoRollback?: boolean;
}

