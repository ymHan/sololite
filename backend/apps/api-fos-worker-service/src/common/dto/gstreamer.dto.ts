/**
 * GStreamer 관련 DTO (Data Transfer Object) 정의
 * 
 * 이 파일은 GStreamer 파이프라인과 관련된 모든 데이터 구조를 정의합니다.
 * - 파이프라인 설정
 * - 요소 정보
 * - 파이프라인 상태
 * - 메트릭 정보
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsOptional, IsObject, IsArray, IsBoolean } from 'class-validator';

/**
 * GStreamer 파이프라인 상태 열거형
 * 
 * 파이프라인의 현재 상태를 나타냅니다.
 */
export enum PipelineState {
  VOID_PENDING = 'void-pending',   // 초기 상태
  NULL = 'null',                   // NULL 상태
  READY = 'ready',                 // 준비됨
  PAUSED = 'paused',               // 일시정지
  PLAYING = 'playing',             // 재생 중
  ERROR = 'error',                 // 오류
}

/**
 * GStreamer 요소 타입 열거형
 * 
 * 파이프라인에서 사용되는 요소의 종류를 정의합니다.
 */
export enum ElementType {
  SOURCE = 'source',           // 소스 (입력)
  SINK = 'sink',               // 싱크 (출력)
  FILTER = 'filter',           // 필터 (처리)
  DECODER = 'decoder',         // 디코더
  ENCODER = 'encoder',         // 인코더
  CONVERTER = 'converter',     // 변환기
  OVERLAY = 'overlay',         // 오버레이
  MUXER = 'muxer',             // 멀티플렉서
  DEMUXER = 'demuxer',         // 디멀티플렉서
}

/**
 * GStreamer 요소 정보
 * 
 * 파이프라인의 개별 요소에 대한 정보를 담습니다.
 */
export class GStreamerElement {
  @ApiProperty({ description: '요소 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: '요소 타입', enum: ElementType })
  @IsEnum(ElementType)
  type: ElementType;

  @ApiProperty({ description: '요소 팩토리 이름' })
  @IsString()
  factoryName: string;

  @ApiProperty({ description: '요소가 활성화되었는지 여부' })
  @IsBoolean()
  isActive: boolean;

  @ApiProperty({ description: '요소 상태', enum: PipelineState })
  @IsEnum(PipelineState)
  state: PipelineState;

  @ApiProperty({ description: '요소 속성', required: false })
  @IsObject()
  @IsOptional()
  properties?: Record<string, any>;

  @ApiProperty({ description: '요소 메타데이터', required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

/**
 * GStreamer 파이프라인 설정
 * 
 * GStreamer 파이프라인의 구성 정보를 담습니다.
 */
export class GStreamerPipelineConfig {
  @ApiProperty({ description: '파이프라인 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: '파이프라인 설명' })
  @IsString()
  description: string;

  @ApiProperty({ description: '입력 소스 설정' })
  @IsObject()
  input: {
    type: 'rtmp' | 'file' | 'udp' | 'http';
    url: string;
    format: string;
    resolution: string;
    framerate: number;
    bitrate: number;
  };

  @ApiProperty({ description: '출력 설정' })
  @IsObject()
  output: {
    type: 'rtmp' | 'file' | 'udp' | 'http';
    url: string;
    format: string;
    resolution: string;
    framerate: number;
    bitrate: number;
    codec: string;
  };

  @ApiProperty({ description: '오버레이 설정', type: [Object] })
  @IsArray()
  overlays: Array<{
    type: 'text' | 'image' | 'video';
    position: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    properties: Record<string, any>;
  }>;

  @ApiProperty({ description: '필터 체인', type: [String] })
  @IsArray()
  @IsOptional()
  filters?: string[];

  @ApiProperty({ description: '추가 설정', required: false })
  @IsObject()
  @IsOptional()
  additionalSettings?: Record<string, any>;
}

/**
 * GStreamer 파이프라인 상태
 * 
 * 현재 실행 중인 파이프라인의 상태 정보를 담습니다.
 */
export class GStreamerPipelineStatus {
  @ApiProperty({ description: '파이프라인 ID' })
  @IsString()
  pipelineId: string;

  @ApiProperty({ description: '파이프라인 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: '파이프라인 상태', enum: PipelineState })
  @IsEnum(PipelineState)
  state: PipelineState;

  @ApiProperty({ description: '시작 시간' })
  @IsString()
  startedAt: string;

  @ApiProperty({ description: '실행 시간 (초)' })
  @IsNumber()
  runningTime: number;

  @ApiProperty({ description: '처리된 프레임 수' })
  @IsNumber()
  processedFrames: number;

  @ApiProperty({ description: '현재 FPS' })
  @IsNumber()
  currentFps: number;

  @ApiProperty({ description: '평균 FPS' })
  @IsNumber()
  averageFps: number;

  @ApiProperty({ description: 'CPU 사용률 (%)' })
  @IsNumber()
  cpuUsage: number;

  @ApiProperty({ description: '메모리 사용률 (%)' })
  @IsNumber()
  memoryUsage: number;

  @ApiProperty({ description: '네트워크 대역폭 사용률 (%)' })
  @IsNumber()
  bandwidthUsage: number;

  @ApiProperty({ description: '오류 메시지', required: false })
  @IsString()
  @IsOptional()
  errorMessage?: string;

  @ApiProperty({ description: '경고 메시지', type: [String], required: false })
  @IsArray()
  @IsOptional()
  warnings?: string[];

  @ApiProperty({ description: '요소별 상태', type: [GStreamerElement] })
  @IsArray()
  elements: GStreamerElement[];
}

/**
 * GStreamer 파이프라인 생성 요청 DTO
 * 
 * 새로운 GStreamer 파이프라인을 생성할 때 사용하는 데이터 구조입니다.
 */
export class CreatePipelineRequestDto {
  @ApiProperty({ description: '파이프라인 이름' })
  @IsString()
  name: string;

  @ApiProperty({ description: '파이프라인 설정' })
  @IsObject()
  config: GStreamerPipelineConfig;

  @ApiProperty({ description: '자동 시작 여부', default: false })
  @IsBoolean()
  @IsOptional()
  autoStart?: boolean = false;
}

/**
 * GStreamer 파이프라인 제어 요청 DTO
 * 
 * 기존 파이프라인을 제어할 때 사용하는 데이터 구조입니다.
 */
export class ControlPipelineRequestDto {
  @ApiProperty({ description: '파이프라인 ID' })
  @IsString()
  pipelineId: string;

  @ApiProperty({ description: '제어 명령', enum: ['start', 'stop', 'pause', 'resume', 'restart'] })
  @IsString()
  command: 'start' | 'stop' | 'pause' | 'resume' | 'restart';

  @ApiProperty({ description: '추가 매개변수', required: false })
  @IsObject()
  @IsOptional()
  parameters?: Record<string, any>;
}

/**
 * GStreamer 파이프라인 메트릭 DTO
 * 
 * 파이프라인의 성능 메트릭을 담는 데이터 구조입니다.
 */
export class PipelineMetricsDto {
  @ApiProperty({ description: '파이프라인 ID' })
  @IsString()
  pipelineId: string;

  @ApiProperty({ description: '수집 시간' })
  @IsString()
  timestamp: string;

  @ApiProperty({ description: '성능 메트릭' })
  @IsObject()
  metrics: {
    fps: number;
    bitrate: number;
    latency: number;
    droppedFrames: number;
    cpuUsage: number;
    memoryUsage: number;
    networkUsage: number;
  };

  @ApiProperty({ description: '상태 정보' })
  @IsObject()
  status: {
    state: PipelineState;
    isActive: boolean;
    errorCount: number;
    warningCount: number;
  };
}
