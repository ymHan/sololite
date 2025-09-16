import { IsString, IsOptional, IsEnum, IsNumber, Min, Max, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum Protocol {
  RTMP = 'rtmp',
  HLS = 'hls',
  DASH = 'dash',
}

export enum StreamType {
  LIVE = 'live',
  VOD = 'vod',
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _unusedEnums = { Protocol, StreamType };

export class GetStreamUrlDto {
  @ApiProperty({ description: '파트너 ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  partner_id: string;

  @ApiProperty({ description: '스트림 타입', enum: StreamType, example: StreamType.LIVE })
  @IsEnum(StreamType)
  stream_type: StreamType;

  @ApiProperty({ description: '프로토콜', enum: Protocol, example: Protocol.RTMP })
  @IsEnum(Protocol)
  protocol: Protocol;

  @ApiProperty({ description: '앱 이름', example: 'live' })
  @IsString()
  app: string;

  @ApiPropertyOptional({ description: '스트림 키', example: 'stream123' })
  @IsOptional()
  @IsString()
  stream_key?: string;

  @ApiPropertyOptional({
    description: '최대 노드 나이 (초)',
    example: 30,
    minimum: 10,
    maximum: 300,
  })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(300)
  max_age_sec?: number;

  @ApiPropertyOptional({ description: '캐시 사용 여부', example: true })
  @IsOptional()
  @IsNumber()
  use_cache?: boolean;
}

export class StreamUrlResponseDto {
  @ApiProperty({ description: '스트림 URL' })
  url: string;

  @ApiProperty({ description: '선택된 노드 ID' })
  node_id: string;

  @ApiProperty({ description: '노드 이름' })
  node_name: string;

  @ApiProperty({ description: '라우터 점수' })
  router_score: number;

  @ApiProperty({ description: '캐시 TTL (초)' })
  cache_ttl: number;

  @ApiProperty({ description: '서명 토큰 (선택사항)' })
  signature?: string;

  @ApiProperty({ description: '만료 시간 (ISO 문자열)' })
  expires_at: string;
}

export class GetIngestUrlDto {
  @ApiProperty({ description: '파트너 ID' })
  @IsUUID()
  partner_id: string;

  @ApiProperty({ description: '앱 이름', example: 'live' })
  @IsString()
  app: string;

  @ApiProperty({ description: '스트림 키', example: 'stream123' })
  @IsString()
  stream_key: string;

  @ApiPropertyOptional({ description: '프로토콜', enum: Protocol, default: Protocol.RTMP })
  @IsOptional()
  @IsEnum(Protocol)
  protocol?: Protocol;

  @ApiPropertyOptional({ description: '최대 노드 나이 (초)', default: 30 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(300)
  max_age_sec?: number;
}

export class IngestUrlResponseDto {
  @ApiProperty({ description: '인제스트 URL' })
  ingest_url: string;

  @ApiProperty({ description: '선택된 노드 ID' })
  node_id: string;

  @ApiProperty({ description: '노드 이름' })
  node_name: string;

  @ApiProperty({ description: '라우터 점수' })
  router_score: number;

  @ApiProperty({ description: '캐시 TTL (초)' })
  cache_ttl: number;

  @ApiProperty({ description: '만료 시간 (ISO 문자열)' })
  expires_at: string;
}

export class GetPlaybackUrlDto {
  @ApiProperty({ description: '파트너 ID' })
  @IsUUID()
  partner_id: string;

  @ApiProperty({ description: '앱 이름', example: 'live' })
  @IsString()
  app: string;

  @ApiProperty({ description: '스트림 키', example: 'stream123' })
  @IsString()
  stream_key: string;

  @ApiPropertyOptional({ description: '프로토콜', enum: Protocol, default: Protocol.HLS })
  @IsOptional()
  @IsEnum(Protocol)
  protocol?: Protocol;

  @ApiPropertyOptional({ description: '최대 노드 나이 (초)', default: 30 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(300)
  max_age_sec?: number;
}

export class PlaybackUrlResponseDto {
  @ApiProperty({ description: '재생 URL' })
  playback_url: string;

  @ApiProperty({ description: '선택된 노드 ID' })
  node_id: string;

  @ApiProperty({ description: '노드 이름' })
  node_name: string;

  @ApiProperty({ description: '라우터 점수' })
  router_score: number;

  @ApiProperty({ description: '캐시 TTL (초)' })
  cache_ttl: number;

  @ApiProperty({ description: '만료 시간 (ISO 문자열)' })
  expires_at: string;
}
