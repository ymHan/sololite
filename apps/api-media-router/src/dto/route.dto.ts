import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsObject,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum RouteType {
  LIVE = 'live',
  RECORDING = 'recording',
  ARCHIVE = 'archive',
  PREVIEW = 'preview',
}

export enum RouteStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  PENDING = 'pending',
  ERROR = 'error',
  MAINTENANCE = 'maintenance',
}

export class CreateRouteDto {
  @ApiProperty({ description: '라우트 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: '라우트 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '소스 카메라 ID' })
  @IsString()
  sourceCameraId: string;

  @ApiProperty({ description: '라우트 타입', enum: RouteType })
  @IsEnum(RouteType)
  type: RouteType;

  @ApiProperty({ description: '대상 URL' })
  @IsString()
  targetUrl: string;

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

export class UpdateRouteDto {
  @ApiPropertyOptional({ description: '라우트 이름' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '라우트 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '대상 URL' })
  @IsOptional()
  @IsString()
  targetUrl?: string;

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

  @ApiPropertyOptional({ description: '라우트 상태', enum: RouteStatus })
  @IsOptional()
  @IsEnum(RouteStatus)
  status?: RouteStatus;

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

export class RouteQueryDto {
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

  @ApiPropertyOptional({ description: '라우트 상태', enum: RouteStatus })
  @IsOptional()
  @IsEnum(RouteStatus)
  status?: RouteStatus;

  @ApiPropertyOptional({ description: '라우트 타입', enum: RouteType })
  @IsOptional()
  @IsEnum(RouteType)
  type?: RouteType;

  @ApiPropertyOptional({ description: '소스 카메라 ID' })
  @IsOptional()
  @IsString()
  sourceCameraId?: string;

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
