/**
 * 카메라 자동 목적지 제어 서비스
 * 
 * 이 서비스는 카메라의 오버레이 설정에 따라 자동으로 목적지를 결정합니다.
 * - "오버레이 없음 = Wowza", "있음 = Worker" 자동 설정
 * - 향후 Dahua API 연동 지원
 * - 카메라별 설정 관리
 * - 실시간 오버레이 상태 모니터링
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';

/**
 * 카메라 정보
 */
export interface CameraInfo {
  /** 카메라 ID */
  cameraId: string;
  /** 카메라 이름 */
  cameraName: string;
  /** 카메라 IP 주소 */
  ipAddress: string;
  /** 카메라 타입 (dahua, hikvision, generic) */
  type: 'dahua' | 'hikvision' | 'generic';
  /** RTMP 스트림 URL */
  rtmpUrl: string;
  /** 오버레이 기본 설정 */
  defaultOverlay: boolean;
  /** 현재 오버레이 상태 */
  overlayEnabled: boolean;
  /** 현재 할당된 목적지 */
  currentDestination: 'wowza' | 'worker';
  /** 마지막 상태 확인 시간 */
  lastStatusCheck: string;
  /** 카메라 상태 */
  status: 'online' | 'offline' | 'error';
}

/**
 * 오버레이 설정
 */
export interface OverlaySettings {
  /** 텍스트 오버레이 */
  text?: {
    content: string;
    position: 'top-left' | 'top-center' | 'top-right' | 'center' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    fontSize: number;
    color: string;
  };
  /** 이미지 오버레이 */
  image?: {
    path: string;
    position: 'top-left' | 'top-center' | 'top-right' | 'center' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    opacity: number;
  };
  /** 타임스탬프 */
  timestamp?: {
    enabled: boolean;
    format: string;
    position: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  };
  /** 워터마크 */
  watermark?: {
    enabled: boolean;
    imagePath: string;
    position: 'top-left' | 'top-center' | 'top-right' | 'center' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    opacity: number;
  };
}

/**
 * Dahua API 응답
 */
export interface DahuaApiResponse {
  success: boolean;
  data?: any;
  error?: string;
}

@Injectable()
export class CameraDestinationService {
  private readonly logger = new Logger(CameraDestinationService.name);
  
  // ===== 설정 =====
  private autoDestinationEnabled: boolean;
  private dahuaApiEnabled: boolean;
  private dahuaApiEndpoint: string;
  private dahuaApiToken: string;
  private defaultNoOverlayDestination: 'wowza' | 'worker';
  private defaultWithOverlayDestination: 'wowza' | 'worker';
  
  // ===== 카메라 관리 =====
  private cameras: Map<string, CameraInfo> = new Map();
  private overlaySettings: Map<string, OverlaySettings> = new Map();
  private destinationHistory: Map<string, Array<{ timestamp: string; destination: 'wowza' | 'worker'; reason: string }>> = new Map();

  constructor(private configService: ConfigService) {
    this.autoDestinationEnabled = this.configService.get<boolean>('environment.cameraAutoDestinationEnabled');
    this.dahuaApiEnabled = this.configService.get<boolean>('environment.dahuaApiEnabled');
    this.dahuaApiEndpoint = this.configService.get<string>('environment.dahuaApiEndpoint');
    this.dahuaApiToken = this.configService.get<string>('environment.dahuaApiToken');
    this.defaultNoOverlayDestination = this.configService.get<'wowza' | 'worker'>('environment.defaultNoOverlayDestination');
    this.defaultWithOverlayDestination = this.configService.get<'wowza' | 'worker'>('environment.defaultWithOverlayDestination');
  }

  /**
   * 카메라 등록
   * 
   * @param cameraInfo 카메라 정보
   * @returns 등록 성공 여부
   */
  async registerCamera(cameraInfo: Omit<CameraInfo, 'lastStatusCheck' | 'status'>): Promise<boolean> {
    try {
      const now = new Date().toISOString();
      const fullCameraInfo: CameraInfo = {
        ...cameraInfo,
        lastStatusCheck: now,
        status: 'online',
      };

      this.cameras.set(cameraInfo.cameraId, fullCameraInfo);
      
      // 기본 오버레이 설정 생성
      if (!this.overlaySettings.has(cameraInfo.cameraId)) {
        this.overlaySettings.set(cameraInfo.cameraId, {
          timestamp: {
            enabled: cameraInfo.defaultOverlay,
            format: 'YYYY-MM-DD HH:mm:ss',
            position: 'bottom-right',
          },
        });
      }

      // 초기 목적지 설정
      await this.updateCameraDestination(cameraInfo.cameraId);
      
      this.logger.log(`Camera ${cameraInfo.cameraId} registered successfully`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to register camera ${cameraInfo.cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 카메라 등록 해제
   * 
   * @param cameraId 카메라 ID
   * @returns 해제 성공 여부
   */
  async unregisterCamera(cameraId: string): Promise<boolean> {
    try {
      this.cameras.delete(cameraId);
      this.overlaySettings.delete(cameraId);
      this.destinationHistory.delete(cameraId);
      
      this.logger.log(`Camera ${cameraId} unregistered successfully`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to unregister camera ${cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 카메라 오버레이 설정 업데이트
   * 
   * @param cameraId 카메라 ID
   * @param overlaySettings 오버레이 설정
   * @returns 업데이트 성공 여부
   */
  async updateOverlaySettings(cameraId: string, overlaySettings: OverlaySettings): Promise<boolean> {
    try {
      const camera = this.cameras.get(cameraId);
      if (!camera) {
        this.logger.warn(`Camera ${cameraId} not found for overlay settings update`);
        return false;
      }

      // 오버레이 설정 저장
      this.overlaySettings.set(cameraId, overlaySettings);
      
      // 오버레이 상태 업데이트
      const hasOverlay = this.hasActiveOverlay(overlaySettings);
      camera.overlayEnabled = hasOverlay;
      
      // 목적지 자동 업데이트
      await this.updateCameraDestination(cameraId);
      
      this.logger.log(`Overlay settings updated for camera ${cameraId}, overlay enabled: ${hasOverlay}`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to update overlay settings for camera ${cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 카메라 목적지 자동 업데이트
   * 
   * @param cameraId 카메라 ID
   * @returns 업데이트 성공 여부
   */
  async updateCameraDestination(cameraId: string): Promise<boolean> {
    try {
      const camera = this.cameras.get(cameraId);
      if (!camera) {
        this.logger.warn(`Camera ${cameraId} not found for destination update`);
        return false;
      }

      // 오버레이 상태에 따른 목적지 결정
      const newDestination = camera.overlayEnabled 
        ? this.defaultWithOverlayDestination 
        : this.defaultNoOverlayDestination;

      // 목적지 변경 감지
      if (camera.currentDestination !== newDestination) {
        const oldDestination = camera.currentDestination;
        camera.currentDestination = newDestination;
        
        // 변경 이력 기록
        this.recordDestinationChange(cameraId, newDestination, 
          `Overlay ${camera.overlayEnabled ? 'enabled' : 'disabled'}`);
        
        this.logger.log(`Camera ${cameraId} destination changed: ${oldDestination} -> ${newDestination} (overlay: ${camera.overlayEnabled})`);
      }

      return true;
      
    } catch (error) {
      this.logger.error(`Failed to update destination for camera ${cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 수동 목적지 설정
   * 
   * @param cameraId 카메라 ID
   * @param destination 목적지
   * @param reason 변경 사유
   * @returns 설정 성공 여부
   */
  async setManualDestination(cameraId: string, destination: 'wowza' | 'worker', reason: string): Promise<boolean> {
    try {
      const camera = this.cameras.get(cameraId);
      if (!camera) {
        this.logger.warn(`Camera ${cameraId} not found for manual destination setting`);
        return false;
      }

      const oldDestination = camera.currentDestination;
      camera.currentDestination = destination;
      
      // 변경 이력 기록
      this.recordDestinationChange(cameraId, destination, `Manual: ${reason}`);
      
      this.logger.log(`Camera ${cameraId} destination manually set: ${oldDestination} -> ${destination} (reason: ${reason})`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to set manual destination for camera ${cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * Dahua API를 통한 오버레이 상태 확인
   * 
   * @param cameraId 카메라 ID
   * @returns 오버레이 상태 또는 null
   */
  async checkDahuaOverlayStatus(cameraId: string): Promise<boolean | null> {
    if (!this.dahuaApiEnabled) {
      this.logger.debug('Dahua API not enabled');
      return null;
    }

    try {
      const camera = this.cameras.get(cameraId);
      if (!camera || camera.type !== 'dahua') {
        return null;
      }

      // Dahua API 호출
      const response = await this.callDahuaApi(cameraId, 'getOverlayStatus');
      
      if (response.success && response.data) {
        return response.data.overlayEnabled || false;
      }
      
      return null;
      
    } catch (error) {
      this.logger.error(`Failed to check Dahua overlay status for camera ${cameraId}: ${error.message}`);
      return null;
    }
  }

  /**
   * Dahua API를 통한 오버레이 설정
   * 
   * @param cameraId 카메라 ID
   * @param enabled 활성화 여부
   * @returns 설정 성공 여부
   */
  async setDahuaOverlay(cameraId: string, enabled: boolean): Promise<boolean> {
    if (!this.dahuaApiEnabled) {
      this.logger.debug('Dahua API not enabled');
      return false;
    }

    try {
      const camera = this.cameras.get(cameraId);
      if (!camera || camera.type !== 'dahua') {
        this.logger.warn(`Camera ${cameraId} is not a Dahua camera`);
        return false;
      }

      // Dahua API 호출
      const response = await this.callDahuaApi(cameraId, 'setOverlay', { enabled });
      
      if (response.success) {
        // 로컬 상태 업데이트
        camera.overlayEnabled = enabled;
        await this.updateCameraDestination(cameraId);
        
        this.logger.log(`Dahua overlay ${enabled ? 'enabled' : 'disabled'} for camera ${cameraId}`);
        return true;
      }
      
      return false;
      
    } catch (error) {
      this.logger.error(`Failed to set Dahua overlay for camera ${cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 카메라 정보 조회
   * 
   * @param cameraId 카메라 ID
   * @returns 카메라 정보 또는 null
   */
  getCameraInfo(cameraId: string): CameraInfo | null {
    return this.cameras.get(cameraId) || null;
  }

  /**
   * 모든 카메라 정보 조회
   * 
   * @returns 카메라 정보 맵
   */
  getAllCameras(): Map<string, CameraInfo> {
    return new Map(this.cameras);
  }

  /**
   * 카메라 오버레이 설정 조회
   * 
   * @param cameraId 카메라 ID
   * @returns 오버레이 설정 또는 null
   */
  getOverlaySettings(cameraId: string): OverlaySettings | null {
    return this.overlaySettings.get(cameraId) || null;
  }

  /**
   * 카메라 목적지 변경 이력 조회
   * 
   * @param cameraId 카메라 ID
   * @returns 변경 이력 배열
   */
  getDestinationHistory(cameraId: string): Array<{ timestamp: string; destination: 'wowza' | 'worker'; reason: string }> {
    return this.destinationHistory.get(cameraId) || [];
  }

  /**
   * 카메라별 목적지 통계 조회
   * 
   * @returns 목적지별 카메라 수 통계
   */
  getDestinationStats() {
    const stats = {
      wowza: 0,
      worker: 0,
      total: 0,
    };

    for (const camera of this.cameras.values()) {
      stats[camera.currentDestination]++;
      stats.total++;
    }

    return stats;
  }

  // ===== 정기 작업 =====

  /**
   * 정기적인 카메라 상태 확인 (5분마다)
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async checkCameraStatus() {
    if (!this.autoDestinationEnabled) return;

    this.logger.debug('Performing periodic camera status check...');
    
    for (const [cameraId, camera] of this.cameras) {
      try {
        // Dahua 카메라인 경우 API를 통한 상태 확인
        if (camera.type === 'dahua' && this.dahuaApiEnabled) {
          const overlayStatus = await this.checkDahuaOverlayStatus(cameraId);
          if (overlayStatus !== null && overlayStatus !== camera.overlayEnabled) {
            camera.overlayEnabled = overlayStatus;
            await this.updateCameraDestination(cameraId);
          }
        }

        // 카메라 온라인 상태 확인
        const isOnline = await this.checkCameraOnline(camera.ipAddress);
        camera.status = isOnline ? 'online' : 'offline';
        camera.lastStatusCheck = new Date().toISOString();
        
      } catch (error) {
        this.logger.error(`Failed to check status for camera ${cameraId}: ${error.message}`);
        camera.status = 'error';
      }
    }
  }

  // ===== 내부 메서드 =====

  /**
   * 활성 오버레이 존재 여부 확인
   * 
   * @param settings 오버레이 설정
   * @returns 활성 오버레이 존재 여부
   */
  private hasActiveOverlay(settings: OverlaySettings): boolean {
    return !!(
      (settings.text && settings.text.content) ||
      (settings.image && settings.image.path) ||
      (settings.timestamp && settings.timestamp.enabled) ||
      (settings.watermark && settings.watermark.enabled)
    );
  }

  /**
   * 목적지 변경 이력 기록
   * 
   * @param cameraId 카메라 ID
   * @param destination 새 목적지
   * @param reason 변경 사유
   */
  private recordDestinationChange(cameraId: string, destination: 'wowza' | 'worker', reason: string): void {
    const history = this.destinationHistory.get(cameraId) || [];
    const record = {
      timestamp: new Date().toISOString(),
      destination,
      reason,
    };

    history.push(record);
    
    // 최근 100개만 유지
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }

    this.destinationHistory.set(cameraId, history);
  }

  /**
   * Dahua API 호출
   * 
   * @param cameraId 카메라 ID
   * @param method API 메서드
   * @param params API 매개변수
   * @returns API 응답
   */
  private async callDahuaApi(cameraId: string, method: string, params?: any): Promise<DahuaApiResponse> {
    try {
      const camera = this.cameras.get(cameraId);
      if (!camera) {
        return { success: false, error: 'Camera not found' };
      }

      const url = `${this.dahuaApiEndpoint}/api/camera/${cameraId}/${method}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.dahuaApiToken}`,
        },
        body: params ? JSON.stringify(params) : undefined,
      });

      if (!response.ok) {
        return { success: false, error: `HTTP ${response.status}: ${response.statusText}` };
      }

      const data = await response.json();
      return { success: true, data };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 카메라 온라인 상태 확인
   * 
   * @param ipAddress 카메라 IP 주소
   * @returns 온라인 여부
   */
  private async checkCameraOnline(ipAddress: string): Promise<boolean> {
    try {
      // 간단한 ping 테스트 (실제 구현에서는 더 정교한 방법 사용)
      const response = await fetch(`http://${ipAddress}/ping`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}
