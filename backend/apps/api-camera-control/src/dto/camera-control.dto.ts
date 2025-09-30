import { IsString, IsOptional, IsObject, IsArray, IsNumber, IsBoolean, IsEnum } from 'class-validator';

/**
 * 📹 카메라 제어 명령 DTO
 */
export class CameraControlDto {
  /** 디바이스 ID */
  @IsString()
  deviceId: string;

  /** 명령 타입 */
  @IsEnum(['ptz', 'focus', 'zoom', 'stream', 'record', 'snapshot', 'preset', 'position'])
  commandType: string;

  /** 명령 코드 */
  @IsString()
  commandCode: string;

  /** 명령 파라미터 */
  @IsOptional()
  @IsObject()
  parameters?: Record<string, any>;

  /** 우선순위 */
  @IsOptional()
  @IsNumber()
  priority?: number;

  /** 예약 실행 시간 */
  @IsOptional()
  scheduledAt?: Date;

  /** 메타데이터 */
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * 📹 PTZ 제어 명령 DTO
 */
export class PtzControlDto {
  /** 디바이스 ID */
  @IsString()
  deviceId: string;

  /** PTZ 동작 */
  @IsEnum(['move_up', 'move_down', 'move_left', 'move_right', 'stop', 'home', 'preset'])
  action: string;

  /** 속도 (1-50) */
  @IsOptional()
  @IsNumber()
  speed?: number;

  /** 패닐 위치 */
  @IsOptional()
  @IsNumber()
  panPosition?: number;

  /** 틸트 위치 */
  @IsOptional()
  @IsNumber()
  tiltPosition?: number;

  /** 프리셋 번호 (프리셋 동작 시) */
  @IsOptional()
  @IsNumber()
  presetNumber?: number;

  /** 지속 시간 (밀리초) */
  @IsOptional()
  @IsNumber()
  duration?: number;
}

/**
 * 📹 줌 제어 명령 DTO
 */
export class ZoomControlDto {
  /** 디바이스 ID */
  @IsString()
  deviceId: string;

  /** 줌 동작 */
  @IsEnum(['zoom_in', 'zoom_out', 'zoom_stop', 'zoom_reset'])
  action: string;

  /** 줌 속도 (1-50) */
  @IsOptional()
  @IsNumber()
  speed?: number;

  /** 줌 배율 (1-50x) */
  @IsOptional()
  @IsNumber()
  magnification?: number;

  /** 지속 시간 (밀리초) */
  @IsOptional()
  @IsNumber()
  duration?: number;
}

/**
 * 📹 포커스 제어 명령 DTO
 */
export class FocusControlDto {
  /** 디바이스 ID */
  @IsString()
  deviceId: string;

  /** 포커스 동작 */
  @IsEnum(['focus_far', 'focus_near', 'focus_stop', 'auto_focus', 'manual_focus'])
  action: string;

  /** 포커스 속도 (1-50) */
  @IsOptional()
  @IsNumber()
  speed?: number;

  /** 포커스 위치 (0-65535) */
  @IsOptional()
  @IsNumber()
  focusPosition?: number;

  /** 지속 시간 (밀리초) */
  @IsOptional()
  @IsNumber()
  duration?: number;
}

/**
 * 📹 카메라 프리셋 생성/수정 DTO
 */
export class CameraPresetDto {
  /** 디바이스 ID */
  @IsString()
  deviceId: string;

  /** 프리셋 번호 */
  @IsNumber()
  presetNumber: number;

  /** 프리셋 이름 */
  @IsString()
  presetName: string;

  /** 설명 */
  @IsOptional()
  @IsString()
  description?: string;

  /** 이미지 스냅샷 생성 여부 */
  @IsOptional()
  @IsBoolean()
  createSnapshot?: boolean;

  /** 태그 */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  /** 메타데이터 */
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * 📹 카메라 프리셋 요약 DTO
 */
export class CameraPresetQueryDto {
  /** 디바이스 ID */
  @IsString()
  deviceId: string;

  /** 페이지 번호 */
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  /** 페이지 크기 */
  @IsOptional()
  @IsNumber()
  limit?: number = 10;

  /** 검색어 */
  @IsOptional()
  @IsString()
  search?: string;

  /** 활성 상태 필터 */
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/**
 * 📹 카메라 세션 생성 DTO
 */
export class CreateCameraSessionDto {
  /** 디바이스 ID */
  @IsString()
  deviceId: string;

  /** 세션 타입 */
  @IsEnum(['control', 'monitoring', 'recording'])
  sessionType: string;

  /** 세션 유효 시간 (초) */
  @IsOptional()
  @IsNumber()
  timeoutSeconds?: number = 3600;

  /** 알림 설정 */
  @IsOptional()
  @IsObject()
  notificationSettings?: Record<string, any>;

  /** 메타데이터 */
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * 📹 카메라 세션 상태 업데이트 DTO
 */
export class UpdateCameraSessionDto {
  /** 세션 상태 */
  @IsOptional()
  @IsEnum(['active', 'paused', 'terminated', 'expired'])
  sessionStatus?: string;

  /** 현재 카메라 상태 */
  @IsOptional()
  @IsObject()
  currentStatus?: Record<string, any>;

  /** 현재 패닐/틸트 위치 */
  @IsOptional()
  @IsObject()
  currentPanTilt?: Record<string, any>;

  /** 현재 줌/포커스 위치 */
  @IsOptional()
  @IsObject()
  currentZoomFocus?: Record<string, any>;

  /** 품질 점수 */
  @IsOptional()
  @IsNumber()
  qualityScore?: number;
}
