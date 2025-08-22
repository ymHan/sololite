/**
 * Dahua RTMP 설정 DTO
 */

/**
 * Dahua RTMP_NVR 기본 설정
 */
export class DahuaRtmpConfigDto {
  Enable: boolean = false;
  Address: string = '';
  Port: number = 1935;
  StreamPath: string = '';
  Main: DahuaRtmpMainConfig[] = [];
  Sub: DahuaRtmpSubConfig[] = [];
  Audio: boolean = true;
  Video: boolean = true;
  FrameRate: number = 25;
  BitRate: number = 2048;
  Quality: 'High' | 'Medium' | 'Low' = 'High';
  GOP: number = 50;
  Profile: 'Main' | 'Baseline' | 'High' = 'Main';
}

/**
 * Dahua RTMP Main 스트림 설정
 */
export class DahuaRtmpMainConfig {
  Enable: boolean = true;
  Url: string = '';
  StreamName: string = '';
  Resolution: string = '1920x1080';
  FrameRate: number = 25;
  BitRate: number = 2048;
  Quality: 'High' | 'Medium' | 'Low' = 'High';
  GOP: number = 50;
  Profile: 'Main' | 'Baseline' | 'High' = 'Main';
}

/**
 * Dahua RTMP Sub 스트림 설정
 */
export class DahuaRtmpSubConfig {
  Enable: boolean = false;
  Url: string = '';
  StreamName: string = '';
  Resolution: string = '640x480';
  FrameRate: number = 15;
  BitRate: number = 512;
  Quality: 'High' | 'Medium' | 'Low' = 'Medium';
  GOP: number = 30;
  Profile: 'Main' | 'Baseline' | 'High' = 'Baseline';
}

/**
 * Dahua 카메라 정보
 */
export class DahuaCameraInfoDto {
  cameraId: string;
  name: string;
  ipAddress: string;
  port: number = 80;
  username: string;
  password: string;
  model: string;
  firmware: string;
  location: string;
  currentRtmpTarget: RtmpTargetDto;
  defaultRtmpTarget: RtmpTargetDto;
  isOverlayActive: boolean = false;
  activeOverlayJobId?: string;
}

/**
 * RTMP 타깃 정보
 */
export class RtmpTargetDto {
  type: 'wowza' | 'mediamtx' | 'worker' | 'custom';
  host: string;
  port: number = 1935;
  app: string = 'live';
  streamKey: string;
  fullUrl: string;
  description?: string;
}

/**
 * RTMP 타깃 변경 요청
 */
export class ChangeRtmpTargetDto {
  cameraId: string;
  newTarget: RtmpTargetDto;
  reason: 'overlay' | 'recording' | 'monitoring' | 'custom';
  overlayJobId?: string;
  duration?: number; // 초 단위, 0이면 영구 변경
  revertAfterJob?: boolean; // 작업 완료 후 기본 타깃으로 복원
}

/**
 * RTMP 타깃 변경 응답
 */
export class ChangeRtmpTargetResponseDto {
  success: boolean;
  message: string;
  cameraId: string;
  oldTarget: RtmpTargetDto;
  newTarget: RtmpTargetDto;
  changeTime: Date;
  estimatedRevertTime?: Date;
}

/**
 * Dahua API 응답
 */
export class DahuaApiResponseDto {
  success: boolean;
  code: number;
  message: string;
  data?: any;
  error?: string;
}

/**
 * 카메라 RTMP 설정 백업
 */
export class RtmpConfigBackupDto {
  cameraId: string;
  originalConfig: DahuaRtmpConfigDto;
  backupTime: Date;
  backupReason: string;
  restored: boolean = false;
  restoreTime?: Date;
}
