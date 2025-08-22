/**
 * 오버레이 작업 관련 DTO (Data Transfer Object) 정의
 * 
 * 이 파일은 오버레이 작업과 관련된 모든 데이터 구조를 정의합니다.
 * - 오버레이 작업 요청/응답
 * - 오버레이 설정
 * - 작업 상태
 * - GStreamer 파이프라인 정보
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsOptional, IsObject, IsBoolean } from 'class-validator';

/**
 * 오버레이 타입 열거형
 * 
 * 지원하는 오버레이의 종류를 정의합니다.
 */
export enum OverlayType {
  TEXT = 'text',           // 텍스트 오버레이
  IMAGE = 'image',         // 이미지 오버레이
  VIDEO = 'video',         // 비디오 오버레이
  WATERMARK = 'watermark', // 워터마크
  TIMESTAMP = 'timestamp', // 타임스탬프
  LOGO = 'logo',           // 로고
  CUSTOM = 'custom',       // 사용자 정의
}

/**
 * 오버레이 위치 열거형
 * 
 * 오버레이가 표시될 위치를 정의합니다.
 */
export enum OverlayPosition {
  TOP_LEFT = 'top-left',
  TOP_CENTER = 'top-center',
  TOP_RIGHT = 'top-right',
  CENTER_LEFT = 'center-left',
  CENTER = 'center',
  CENTER_RIGHT = 'center-right',
  BOTTOM_LEFT = 'bottom-left',
  BOTTOM_CENTER = 'bottom-center',
  BOTTOM_RIGHT = 'bottom-right',
}

/**
 * 오버레이 작업 상태 열거형
 * 
 * 오버레이 작업의 현재 상태를 나타냅니다.
 */
export enum OverlayJobStatus {
  PENDING = 'pending',       // 대기 중
  PROCESSING = 'processing', // 처리 중
  COMPLETED = 'completed',   // 완료
  FAILED = 'failed',         // 실패
  CANCELLED = 'cancelled',   // 취소됨
}

/**
 * 오버레이 설정 인터페이스
 * 
 * 오버레이의 상세 설정 정보를 담습니다.
 */
export interface OverlayConfig {
  /** 오버레이 타입 */
  type: OverlayType;
  /** 오버레이 위치 */
  position: OverlayPosition;
  /** X 좌표 (픽셀) */
  x?: number;
  /** Y 좌표 (픽셀) */
  y?: number;
  /** 너비 (픽셀) */
  width?: number;
  /** 높이 (픽셀) */
  height?: number;
  /** 투명도 (0.0-1.0) */
  opacity?: number;
  /** 회전 각도 (도) */
  rotation?: number;
  /** 애니메이션 효과 */
  animation?: string;
  /** 추가 설정 (타입별) */
  properties?: Record<string, any>;
}

/**
 * 텍스트 오버레이 설정
 * 
 * 텍스트 타입 오버레이의 상세 설정입니다.
 */
export class TextOverlayConfig implements OverlayConfig {
  @ApiProperty({ description: '오버레이 타입', enum: OverlayType, default: OverlayType.TEXT })
  @IsEnum(OverlayType)
  type: OverlayType = OverlayType.TEXT;

  @ApiProperty({ description: '오버레이 위치', enum: OverlayPosition })
  @IsEnum(OverlayPosition)
  position: OverlayPosition;

  @ApiProperty({ description: 'X 좌표 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  x?: number;

  @ApiProperty({ description: 'Y 좌표 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  y?: number;

  @ApiProperty({ description: '너비 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  width?: number;

  @ApiProperty({ description: '높이 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  height?: number;

  @ApiProperty({ description: '투명도 (0.0-1.0)', default: 1.0 })
  @IsNumber()
  @IsOptional()
  opacity?: number = 1.0;

  @ApiProperty({ description: '회전 각도 (도)', default: 0 })
  @IsNumber()
  @IsOptional()
  rotation?: number = 0;

  @ApiProperty({ description: '애니메이션 효과', required: false })
  @IsString()
  @IsOptional()
  animation?: string;

  @ApiProperty({ description: '텍스트 내용' })
  @IsString()
  text: string;

  @ApiProperty({ description: '폰트 이름', default: 'Sans' })
  @IsString()
  @IsOptional()
  font?: string = 'Sans';

  @ApiProperty({ description: '폰트 크기', default: 24 })
  @IsNumber()
  @IsOptional()
  fontSize?: number = 24;

  @ApiProperty({ description: '폰트 색상', default: 'white' })
  @IsString()
  @IsOptional()
  color?: string = 'white';

  @ApiProperty({ description: '배경 색상', required: false })
  @IsString()
  @IsOptional()
  backgroundColor?: string;

  @ApiProperty({ description: '테두리 색상', required: false })
  @IsString()
  @IsOptional()
  borderColor?: string;

  @ApiProperty({ description: '테두리 두께', default: 0 })
  @IsNumber()
  @IsOptional()
  borderWidth?: number = 0;
}

/**
 * 이미지 오버레이 설정
 * 
 * 이미지 타입 오버레이의 상세 설정입니다.
 */
export class ImageOverlayConfig implements OverlayConfig {
  @ApiProperty({ description: '오버레이 타입', enum: OverlayType, default: OverlayType.IMAGE })
  @IsEnum(OverlayType)
  type: OverlayType = OverlayType.IMAGE;

  @ApiProperty({ description: '오버레이 위치', enum: OverlayPosition })
  @IsEnum(OverlayPosition)
  position: OverlayPosition;

  @ApiProperty({ description: 'X 좌표 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  x?: number;

  @ApiProperty({ description: 'Y 좌표 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  y?: number;

  @ApiProperty({ description: '너비 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  width?: number;

  @ApiProperty({ description: '높이 (픽셀)', required: false })
  @IsNumber()
  @IsOptional()
  height?: number;

  @ApiProperty({ description: '투명도 (0.0-1.0)', default: 1.0 })
  @IsNumber()
  @IsOptional()
  opacity?: number = 1.0;

  @ApiProperty({ description: '회전 각도 (도)', default: 0 })
  @IsNumber()
  @IsOptional()
  rotation?: number = 0;

  @ApiProperty({ description: '애니메이션 효과', required: false })
  @IsString()
  @IsOptional()
  animation?: string;

  @ApiProperty({ description: '이미지 파일 경로 또는 URL' })
  @IsString()
  imagePath: string;

  @ApiProperty({ description: '이미지 형식', required: false })
  @IsString()
  @IsOptional()
  format?: string;

  @ApiProperty({ description: '이미지 품질 (1-100)', default: 90 })
  @IsNumber()
  @IsOptional()
  quality?: number = 90;
}

/**
 * 오버레이 작업 요청 DTO
 * 
 * 오버레이 작업을 요청할 때 사용하는 데이터 구조입니다.
 */
export class OverlayJobRequestDto {
  @ApiProperty({ description: '작업 ID (고유 식별자)' })
  @IsString()
  jobId: string;

  @ApiProperty({ description: '입력 RTMP 스트림 URL' })
  @IsString()
  inputStreamUrl: string;

  @ApiProperty({ description: '출력 Wowza 스트림 URL' })
  @IsString()
  outputStreamUrl: string;

  @ApiProperty({ description: '오버레이 설정 목록', type: [TextOverlayConfig, ImageOverlayConfig] })
  @IsObject()
  overlays: (TextOverlayConfig | ImageOverlayConfig)[];

  @ApiProperty({ description: '우선순위 (1-10, 높을수록 우선)', default: 5 })
  @IsNumber()
  @IsOptional()
  priority?: number = 5;

  @ApiProperty({ description: '예상 처리 시간 (초)', default: 30 })
  @IsNumber()
  @IsOptional()
  estimatedDuration?: number = 30;

  @ApiProperty({ description: '작업 메타데이터', required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

/**
 * 오버레이 작업 응답 DTO
 * 
 * 오버레이 작업 처리 결과를 반환할 때 사용하는 데이터 구조입니다.
 */
export class OverlayJobResponseDto {
  @ApiProperty({ description: '작업 ID' })
  @IsString()
  jobId: string;

  @ApiProperty({ description: '작업 상태', enum: OverlayJobStatus })
  @IsEnum(OverlayJobStatus)
  status: OverlayJobStatus;

  @ApiProperty({ description: '작업 시작 시간' })
  @IsString()
  startedAt: string;

  @ApiProperty({ description: '작업 완료 시간', required: false })
  @IsString()
  @IsOptional()
  completedAt?: string;

  @ApiProperty({ description: '처리된 프레임 수', default: 0 })
  @IsNumber()
  @IsOptional()
  processedFrames?: number = 0;

  @ApiProperty({ description: '처리 속도 (FPS)', required: false })
  @IsNumber()
  @IsOptional()
  processingFps?: number;

  @ApiProperty({ description: '오류 메시지', required: false })
  @IsString()
  @IsOptional()
  errorMessage?: string;

  @ApiProperty({ description: '출력 스트림 URL' })
  @IsString()
  outputStreamUrl: string;

  @ApiProperty({ description: '작업 진행률 (0-100)', default: 0 })
  @IsNumber()
  @IsOptional()
  progress?: number = 0;
}

/**
 * 오버레이 작업 상태 업데이트 DTO
 * 
 * 작업 상태를 업데이트할 때 사용하는 데이터 구조입니다.
 */
export class OverlayJobStatusUpdateDto {
  @ApiProperty({ description: '작업 ID' })
  @IsString()
  jobId: string;

  @ApiProperty({ description: '새로운 작업 상태', enum: OverlayJobStatus })
  @IsEnum(OverlayJobStatus)
  status: OverlayJobStatus;

  @ApiProperty({ description: '작업 진행률 (0-100)', required: false })
  @IsNumber()
  @IsOptional()
  progress?: number;

  @ApiProperty({ description: '처리된 프레임 수', required: false })
  @IsNumber()
  @IsOptional()
  processedFrames?: number;

  @ApiProperty({ description: '처리 속도 (FPS)', required: false })
  @IsNumber()
  @IsOptional()
  processingFps?: number;

  @ApiProperty({ description: '오류 메시지', required: false })
  @IsString()
  @IsOptional()
  errorMessage?: string;

  @ApiProperty({ description: '추가 메타데이터', required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
