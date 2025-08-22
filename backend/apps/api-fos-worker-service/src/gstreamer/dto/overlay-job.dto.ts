/**
 * 오버레이 작업 요청 DTO
 */
export class OverlayJobDto {
  jobId: string;
  streamId?: string;
  cameraId?: string;
  sourceUrl: string;
  streamKey: string;
  overlays: OverlayConfigDto[];
  codec?: 'x264' | 'nvenc' | 'auto';
  priority?: 'low' | 'normal' | 'high';
  metadata?: Record<string, any>;
}

/**
 * 오버레이 설정 DTO
 */
export class OverlayConfigDto {
  type: 'text' | 'image' | 'video';
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center' | 'custom';
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  properties: {
    // 텍스트 오버레이
    text?: string;
    fontSize?: number;
    color?: string;
    backgroundColor?: string;
    fontFamily?: string;
    
    // 이미지 오버레이
    imagePath?: string;
    imageUrl?: string;
    
    // 비디오 오버레이
    videoUrl?: string;
    loop?: boolean;
    
    // 공통 속성
    opacity?: number;
    rotation?: number;
    zIndex?: number;
    [key: string]: any;
  };
}

/**
 * 오버레이 작업 응답 DTO
 */
export class OverlayJobResponseDto {
  jobId: string;
  assignedWorker: string;
  status: 'assigned' | 'processing' | 'completed' | 'failed';
  message?: string;
  estimatedDuration?: number;
  outputUrl?: string;
}

/**
 * 오버레이 작업 상태 DTO
 */
export class OverlayJobStatusDto {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress?: number;
  startTime?: Date;
  endTime?: Date;
  errorMessage?: string;
  outputUrl?: string;
  metrics?: {
    fps: number;
    bitrate: number;
    cpuUsage: number;
    memoryUsage: number;
  };
}

/**
 * 오버레이 작업 취소 DTO
 */
export class CancelOverlayJobDto {
  jobId: string;
  reason?: string;
}

/**
 * 오버레이 작업 업데이트 DTO
 */
export class UpdateOverlayJobDto {
  jobId: string;
  overlays?: OverlayConfigDto[];
  codec?: 'x264' | 'nvenc' | 'auto';
  priority?: 'low' | 'normal' | 'high';
}
