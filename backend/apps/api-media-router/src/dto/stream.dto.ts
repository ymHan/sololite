import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsObject,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum StreamType {
  RTMP = 'rtmp',
  HLS = 'hls',
  DASH = 'dash',
  WEBRTC = 'webrtc',
  SRT = 'srt',
}

export enum StreamStatus {
  CREATED = 'created',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  STARTING = 'starting',
  STOPPING = 'stopping',
  STOPPED = 'stopped',
  ERROR = 'error',
  CONNECTING = 'connecting',
  DISCONNECTED = 'disconnected',
}

export class CreateStreamDto {
  @ApiProperty({ description: '스트림 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: '스트림 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '카메라 ID' })
  @IsString()
  cameraId: string;

  @ApiProperty({ description: '스트림 타입', enum: StreamType })
  @IsEnum(StreamType)
  type: StreamType;

  @ApiProperty({ description: '스트림 URL' })
  @IsString()
  streamUrl: string;

  @ApiProperty({ description: '스트림 키' })
  @IsString()
  streamKey: string;

  @ApiProperty({ description: '비트레이트 (kbps)' })
  @IsNumber()
  @Min(100)
  @Max(10000)
  bitrate: number;

  @ApiProperty({ description: '해상도' })
  @IsString()
  resolution: string;

  @ApiProperty({ description: '프레임레이트' })
  @IsNumber()
  @Min(15)
  @Max(60)
  framerate: number;

  @ApiProperty({ description: '코덱' })
  @IsString()
  codec: string;

  @ApiProperty({ description: '품질 설정' })
  @IsString()
  quality: string;

  @ApiPropertyOptional({ description: '자동 시작 여부' })
  @IsOptional()
  @IsBoolean()
  autoStart?: boolean = false;

  @ApiPropertyOptional({ description: '녹화 여부' })
  @IsOptional()
  @IsBoolean()
  recording?: boolean = false;

  @ApiPropertyOptional({ description: '추가 설정' })
  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;

  @ApiPropertyOptional({ description: '태그' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class UpdateStreamDto {
  @ApiPropertyOptional({ description: '스트림 이름' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '스트림 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '스트림 URL' })
  @IsOptional()
  @IsString()
  streamUrl?: string;

  @ApiPropertyOptional({ description: '스트림 키' })
  @IsOptional()
  @IsString()
  streamKey?: string;

  @ApiPropertyOptional({ description: '비트레이트 (kbps)' })
  @IsOptional()
  @IsNumber()
  @Min(100)
  @Max(10000)
  bitrate?: number;

  @ApiPropertyOptional({ description: '해상도' })
  @IsOptional()
  @IsString()
  resolution?: string;

  @ApiPropertyOptional({ description: '프레임레이트' })
  @IsOptional()
  @IsNumber()
  @Min(15)
  @Max(60)
  framerate?: number;

  @ApiPropertyOptional({ description: '코덱' })
  @IsOptional()
  @IsString()
  codec?: string;

  @ApiPropertyOptional({ description: '품질 설정' })
  @IsOptional()
  @IsString()
  quality?: string;

  @ApiPropertyOptional({ description: '스트림 상태', enum: StreamStatus })
  @IsOptional()
  @IsEnum(StreamStatus)
  status?: StreamStatus;

  @ApiPropertyOptional({ description: '녹화 여부' })
  @IsOptional()
  @IsBoolean()
  recording?: boolean;

  @ApiPropertyOptional({ description: '추가 설정' })
  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;

  @ApiPropertyOptional({ description: '태그' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class StreamQueryDto {
  @ApiPropertyOptional({ description: '페이지 번호', default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '페이지 크기', default: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '스트림 상태', enum: StreamStatus })
  @IsOptional()
  @IsEnum(StreamStatus)
  status?: StreamStatus;

  @ApiPropertyOptional({ description: '스트림 타입', enum: StreamType })
  @IsOptional()
  @IsEnum(StreamType)
  type?: StreamType;

  @ApiPropertyOptional({ description: '카메라 ID' })
  @IsOptional()
  @IsString()
  cameraId?: string;

  @ApiPropertyOptional({ description: '검색 키워드' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: '정렬 필드' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ description: '정렬 방향 (asc, desc)' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
