import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsOptional, IsBoolean, IsDateString } from 'class-validator';

export enum FosWorkerStatus {
  IDLE = 'idle',
  PROCESSING = 'processing',
  BUSY = 'busy',
  OFFLINE = 'offline',
  ERROR = 'error',
}

export enum OverlayType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  WATERMARK = 'watermark',
  TIMESTAMP = 'timestamp',
}

export class FosWorkerInfo {
  @ApiProperty({ description: 'FOS Worker ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'FOS Worker 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'FOS Worker 상태', enum: FosWorkerStatus })
  @IsEnum(FosWorkerStatus)
  status: FosWorkerStatus;

  @ApiProperty({ description: 'FOS Worker 엔드포인트' })
  @IsString()
  endpoint: string;

  @ApiProperty({ description: '현재 처리 중인 작업 수' })
  @IsNumber()
  currentJobs: number;

  @ApiProperty({ description: '최대 동시 처리 가능 작업 수' })
  @IsNumber()
  maxConcurrentJobs: number;

  @ApiProperty({ description: 'CPU 사용률 (%)' })
  @IsNumber()
  cpuUsage: number;

  @ApiProperty({ description: '메모리 사용률 (%)' })
  @IsNumber()
  memoryUsage: number;

  @ApiProperty({ description: '마지막 헬스 체크 시간' })
  @IsDateString()
  lastHealthCheck: string;

  @ApiProperty({ description: '지원하는 오버레이 타입', type: [String] })
  @IsOptional()
  supportedOverlays?: string[];
}

export class OverlayJobDto {
  @ApiProperty({ description: '작업 ID' })
  @IsString()
  jobId: string;

  @ApiProperty({ description: '스트림 ID' })
  @IsString()
  streamId: string;

  @ApiProperty({ description: '오버레이 타입', enum: OverlayType })
  @IsEnum(OverlayType)
  type: OverlayType;

  @ApiProperty({ description: '오버레이 설정 (JSON 문자열)' })
  @IsString()
  config: string;

  @ApiProperty({ description: '우선순위', default: 1 })
  @IsNumber()
  @IsOptional()
  priority?: number;

  @ApiProperty({ description: '예상 처리 시간 (초)', default: 30 })
  @IsNumber()
  @IsOptional()
  estimatedDuration?: number;
}

export class OverlayJobResponseDto {
  @ApiProperty({ description: '작업 ID' })
  @IsString()
  jobId: string;

  @ApiProperty({ description: '할당된 FOS Worker 정보' })
  assignedWorker: FosWorkerInfo;

  @ApiProperty({ description: '작업 상태' })
  @IsString()
  status: string;

  @ApiProperty({ description: '할당 시간' })
  @IsDateString()
  assignedAt: string;

  @ApiProperty({ description: '예상 완료 시간' })
  @IsDateString()
  estimatedCompletion: string;
}

export class FosWorkerHealthCheckDto {
  @ApiProperty({ description: 'FOS Worker ID' })
  @IsString()
  workerId: string;

  @ApiProperty({ description: '상태', enum: FosWorkerStatus })
  @IsEnum(FosWorkerStatus)
  status: FosWorkerStatus;

  @ApiProperty({ description: 'CPU 사용률 (%)' })
  @IsNumber()
  cpuUsage: number;

  @ApiProperty({ description: '메모리 사용률 (%)' })
  @IsNumber()
  memoryUsage: number;

  @ApiProperty({ description: '현재 작업 수' })
  @IsNumber()
  currentJobs: number;

  @ApiProperty({ description: '헬스 체크 시간' })
  @IsDateString()
  timestamp: string;
}

export class FosWorkerRegistrationDto {
  @ApiProperty({ description: 'FOS Worker ID' })
  @IsString()
  workerId: string;

  @ApiProperty({ description: 'FOS Worker 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'FOS Worker 엔드포인트' })
  @IsString()
  endpoint: string;

  @ApiProperty({ description: '최대 동시 처리 가능 작업 수' })
  @IsNumber()
  maxConcurrentJobs: number;

  @ApiProperty({ description: '지원하는 오버레이 타입', type: [String] })
  @IsOptional()
  supportedOverlays?: string[];
}

