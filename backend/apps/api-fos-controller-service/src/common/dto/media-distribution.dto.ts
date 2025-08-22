/**
 * 미디어 배분 관련 DTO (Data Transfer Object) 정의
 * 
 * 이 파일은 미디어 서버 배분과 관련된 모든 데이터 구조를 정의합니다.
 * - 미디어 서버 정보
 * - 스트림 요청/응답
 * - 배분 전략
 * - 서버 상태
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * 미디어 서버 타입 열거형
 * 
 * 지원하는 미디어 서버의 종류를 정의합니다.
 */
export enum MediaServerType {
  RTMP = 'rtmp',      // RTMP (Real-Time Messaging Protocol) 서버
  WOWZA = 'wowza',    // Wowza Media Server
}

/**
 * 스트림 배분 전략 열거형
 * 
 * 미디어 서버에 스트림을 배분하는 다양한 전략을 정의합니다.
 */
export enum DistributionStrategy {
  ROUND_ROBIN = 'round-robin',           // 라운드 로빈: 순차적 배분
  LEAST_CONNECTIONS = 'least-connections', // 최소 연결: 연결 수가 가장 적은 서버에 배분
  WEIGHTED = 'weighted',                 // 가중치 기반: 서버 성능에 따른 차등 배분
  LOAD_BASED = 'load-based',             // 부하 기반: CPU/메모리 사용률 기반 배분
}

/**
 * 미디어 서버 상태 열거형
 * 
 * 서버의 현재 상태를 나타내는 값들을 정의합니다.
 */
export enum ServerStatus {
  HEALTHY = 'healthy',       // 정상: 서버가 정상적으로 동작 중
  UNHEALTHY = 'unhealthy',   // 비정상: 서버에 문제가 있음
  BUSY = 'busy',            // 바쁨: 서버 부하가 높음
  OVERLOADED = 'overloaded', // 과부하: 서버가 과부하 상태
  OFFLINE = 'offline',       // 오프라인: 서버에 연결할 수 없음
}

/**
 * Wowza 서버 전용 메트릭 클래스
 * 
 * Wowza Media Server의 상세한 성능 지표를 담는 클래스입니다.
 * 이 정보를 통해 서버의 부하 상태를 정확하게 판단할 수 있습니다.
 */
export class WowzaMetrics {
  @ApiProperty({ description: '현재 활성 스트림 수' })
  @IsNumber()
  activeStreams: number;        // 현재 처리 중인 스트림 수

  @ApiProperty({ description: '최대 허용 스트림 수' })
  @IsNumber()
  maxStreams: number;           // 서버가 동시에 처리할 수 있는 최대 스트림 수

  @ApiProperty({ description: '현재 활성 연결 수' })
  @IsNumber()
  activeConnections: number;    // 현재 활성화된 클라이언트 연결 수

  @ApiProperty({ description: '최대 허용 연결 수' })
  @IsNumber()
  maxConnections: number;       // 서버가 동시에 처리할 수 있는 최대 연결 수

  @ApiProperty({ description: '네트워크 대역폭 사용률 (%)' })
  @IsNumber()
  bandwidthUsage: number;       // 현재 네트워크 대역폭 사용률 (0-100%)

  @ApiProperty({ description: '디스크 I/O 사용률 (%)' })
  @IsNumber()
  diskIOUsage: number;          // 현재 디스크 I/O 사용률 (0-100%)

  @ApiProperty({ description: 'API 응답 시간 (ms)' })
  @IsNumber()
  apiResponseTime: number;      // API 요청에 대한 응답 시간 (밀리초)

  @ApiProperty({ description: '마지막 API 체크 시간' })
  @IsString()
  lastApiCheck: string;         // 마지막으로 API 상태를 확인한 시간 (ISO 문자열)
}

export class MediaServerInfo {
  @ApiProperty({ description: '미디어 서버 ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: '미디어 서버 타입', enum: MediaServerType })
  @IsEnum(MediaServerType)
  type: MediaServerType;

  @ApiProperty({ description: '미디어 서버 엔드포인트' })
  @IsString()
  endpoint: string;

  @ApiProperty({ description: '미디어 서버 상태', enum: ServerStatus, default: ServerStatus.HEALTHY })
  @IsEnum(ServerStatus)
  @IsOptional()
  status?: ServerStatus;

  @ApiProperty({ description: '현재 연결 수', default: 0 })
  @IsNumber()
  @IsOptional()
  currentConnections?: number;

  @ApiProperty({ description: '최대 연결 수', default: 100 })
  @IsNumber()
  @IsOptional()
  maxConnections?: number;

  @ApiProperty({ description: '서버 가중치 (weighted 전략용)', default: 1 })
  @IsNumber()
  @IsOptional()
  weight?: number;

  @ApiProperty({ description: 'CPU 사용률 (%)', default: 0 })
  @IsNumber()
  @IsOptional()
  cpuUsage?: number;

  @ApiProperty({ description: '메모리 사용률 (%)', default: 0 })
  @IsNumber()
  @IsOptional()
  memoryUsage?: number;

  @ApiProperty({ description: 'Wowza 전용 메트릭 (Wowza 서버인 경우)' })
  @ValidateNested()
  @Type(() => WowzaMetrics)
  @IsOptional()
  wowzaMetrics?: WowzaMetrics;

  @ApiProperty({ description: '부하 점수 (0-100, 높을수록 부하가 큼)', default: 0 })
  @IsNumber()
  @IsOptional()
  loadScore?: number;

  @ApiProperty({ description: '마지막 헬스 체크 시간' })
  @IsString()
  @IsOptional()
  lastHealthCheck?: string;

  @ApiProperty({ description: '연속 실패 횟수', default: 0 })
  @IsNumber()
  @IsOptional()
  consecutiveFailures?: number;
}

export class StreamRequestDto {
  @ApiProperty({ description: '스트림 ID' })
  @IsString()
  streamId: string;

  @ApiProperty({ description: '카메라 ID' })
  @IsString()
  cameraId: string;

  @ApiProperty({ description: '스트림 품질', default: '720p' })
  @IsString()
  @IsOptional()
  quality?: string;

  @ApiProperty({ description: '우선순위', default: 1 })
  @IsNumber()
  @IsOptional()
  priority?: number;

  @ApiProperty({ description: '배분 전략', enum: DistributionStrategy, default: DistributionStrategy.ROUND_ROBIN })
  @IsEnum(DistributionStrategy)
  @IsOptional()
  strategy?: DistributionStrategy;
}

export class StreamResponseDto {
  @ApiProperty({ description: '스트림 ID' })
  @IsString()
  streamId: string;

  @ApiProperty({ description: '할당된 미디어 서버 정보' })
  @ValidateNested()
  @Type(() => MediaServerInfo)
  assignedServer: MediaServerInfo;

  @ApiProperty({ description: '스트림 URL' })
  @IsString()
  streamUrl: string;

  @ApiProperty({ description: '배분 전략' })
  @IsString()
  strategy: string;

  @ApiProperty({ description: '할당 시간' })
  @IsString()
  assignedAt: string;
}

export class MediaDistributionStatusDto {
  @ApiProperty({ description: '전체 미디어 서버 수' })
  @IsNumber()
  totalServers: number;

  @ApiProperty({ description: '활성 서버 수' })
  @IsNumber()
  activeServers: number;

  @ApiProperty({ description: '현재 총 연결 수' })
  @IsNumber()
  totalConnections: number;

  @ApiProperty({ description: '현재 배분 전략' })
  @IsString()
  currentStrategy: string;

  @ApiProperty({ description: '미디어 서버 목록', type: [MediaServerInfo] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MediaServerInfo)
  servers: MediaServerInfo[];
}

export class LoadBalancingConfigDto {
  @ApiProperty({ description: '배분 전략', enum: DistributionStrategy })
  @IsEnum(DistributionStrategy)
  strategy: DistributionStrategy;

  @ApiProperty({ description: '헬스 체크 간격 (ms)', default: 30000 })
  @IsNumber()
  @IsOptional()
  healthCheckInterval?: number;

  @ApiProperty({ description: '서버 가중치 설정', type: 'object' })
  @IsOptional()
  serverWeights?: Record<string, number>;

  @ApiProperty({ description: '최대 재시도 횟수', default: 3 })
  @IsNumber()
  @IsOptional()
  maxRetries?: number;
}
