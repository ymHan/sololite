/**
 * Dahua 카메라 관리 서비스
 * 
 * Dahua 카메라의 RTMP 설정을 관리하고 동적으로 타깃을 변경
 * - RTMP 설정 백업 및 복원
 * - 오버레이 작업 시 워커 노드로 타깃 변경
 * - 작업 완료 후 기본 타깃으로 복원
 */

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter } from 'events';
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import * as crypto from 'crypto';
import { 
  DahuaRtmpConfigDto,
  DahuaCameraInfoDto,
  RtmpTargetDto,
  ChangeRtmpTargetDto,
  ChangeRtmpTargetResponseDto,
  DahuaApiResponseDto,
  RtmpConfigBackupDto
} from './dto/dahua-rtmp.dto';

/**
 * Dahua API 인증 정보
 */
interface DahuaAuthInfo {
  username: string;
  password: string;
  realm?: string;
  nonce?: string;
  qop?: string;
  nc?: string;
  cnonce?: string;
  uri?: string;
  method?: string;
}

@Injectable()
export class DahuaCameraService implements OnModuleInit {
  private readonly logger = new Logger(DahuaCameraService.name);
  private readonly eventEmitter = new EventEmitter();
  
  // 카메라 관리
  private cameras: Map<string, DahuaCameraInfoDto> = new Map();
  private configBackups: Map<string, RtmpConfigBackupDto> = new Map();
  private targetChangeHistory: Map<string, any[]> = new Map();
  
  // HTTP 클라이언트
  private httpClients: Map<string, AxiosInstance> = new Map();
  
  // 설정
  private defaultTimeout: number = 10000;
  private maxRetries: number = 3;
  private retryDelay: number = 2000;

  constructor(private configService: ConfigService) {}

  /**
   * 모듈 초기화
   */
  async onModuleInit() {
    this.logger.log('Dahua camera service initialized');
    
    // 설정된 카메라들 로드
    await this.loadCameraConfigs();
    
    // 정기적인 카메라 상태 체크 시작
    this.startCameraMonitoring();
  }

  /**
   * 카메라 설정 로드
   */
  private async loadCameraConfigs(): Promise<void> {
    try {
      // 환경 변수나 설정 파일에서 카메라 정보 로드
      const cameraConfigs = this.configService.get<any[]>('cameras.dahua') || [];
      
      for (const config of cameraConfigs) {
        const camera: DahuaCameraInfoDto = {
          cameraId: config.cameraId,
          name: config.name,
          ipAddress: config.ipAddress,
          port: config.port || 80,
          username: config.username,
          password: config.password,
          model: config.model || 'Unknown',
          firmware: config.firmware || 'Unknown',
          location: config.location || 'Unknown',
          currentRtmpTarget: config.defaultRtmpTarget,
          defaultRtmpTarget: config.defaultRtmpTarget,
          isOverlayActive: false,
        };
        
        this.cameras.set(camera.cameraId, camera);
        
        // HTTP 클라이언트 생성
        this.createHttpClient(camera);
        
        this.logger.log(`Camera loaded: ${camera.name} (${camera.ipAddress})`);
      }
      
      this.logger.log(`Loaded ${this.cameras.size} cameras`);
      
    } catch (error) {
      this.logger.error(`Failed to load camera configs: ${error.message}`);
    }
  }

  /**
   * HTTP 클라이언트 생성
   */
  private createHttpClient(camera: DahuaCameraInfoDto): void {
    const client = axios.create({
      baseURL: `http://${camera.ipAddress}:${camera.port}`,
      timeout: this.defaultTimeout,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'FOS-Worker-Service/1.0',
      },
    });

    // 요청 인터셉터 (인증 추가)
    client.interceptors.request.use(async (config) => {
      if (config.url?.includes('/cgi-bin/')) {
        const authInfo = await this.getAuthInfo(camera);
        if (authInfo) {
          config.headers.Authorization = this.buildAuthHeader(authInfo, config);
        }
      }
      return config;
    });

    // 응답 인터셉터 (오류 처리)
    client.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // 인증 실패 시 재시도
          this.logger.warn(`Authentication failed for camera ${camera.cameraId}, retrying...`);
          // 인증 정보 갱신 후 재시도 로직
        }
        return Promise.reject(error);
      }
    );

    this.httpClients.set(camera.cameraId, client);
  }

  /**
   * Dahua 인증 정보 획득
   */
  private async getAuthInfo(camera: DahuaCameraInfoDto): Promise<DahuaAuthInfo | null> {
    try {
      const client = this.httpClients.get(camera.cameraId);
      if (!client) return null;

      // 기본 인증 정보
      const authInfo: DahuaAuthInfo = {
        username: camera.username,
        password: camera.password,
      };

      // Digest 인증이 필요한 경우
      try {
        const response = await client.get('/cgi-bin/global.cgi?action=getCurrentTime', {
          validateStatus: (status) => status === 401, // 401 응답을 기대
        });

        if (response.status === 401) {
          const authHeader = response.headers['www-authenticate'];
          if (authHeader) {
            const digestInfo = this.parseDigestAuth(authHeader);
            Object.assign(authInfo, digestInfo);
          }
        }
      } catch (error) {
        // 기본 인증으로 진행
      }

      return authInfo;
    } catch (error) {
      this.logger.error(`Failed to get auth info for camera ${camera.cameraId}: ${error.message}`);
      return null;
    }
  }

  /**
   * Digest 인증 헤더 파싱
   */
  private parseDigestAuth(authHeader: string): Partial<DahuaAuthInfo> {
    const result: Partial<DahuaAuthInfo> = {};
    
    // WWW-Authenticate: Digest realm="IP Camera(D1234)", nonce="abc123", qop="auth"
    const realmMatch = authHeader.match(/realm="([^"]+)"/);
    const nonceMatch = authHeader.match(/nonce="([^"]+)"/);
    const qopMatch = authHeader.match(/qop="([^"]+)"/);
    
    if (realmMatch) result.realm = realmMatch[1];
    if (nonceMatch) result.nonce = nonceMatch[1];
    if (qopMatch) result.qop = qopMatch[1];
    
    return result;
  }

  /**
   * 인증 헤더 생성
   */
  private buildAuthHeader(authInfo: DahuaAuthInfo, config: AxiosRequestConfig): string {
    if (authInfo.realm && authInfo.nonce) {
      // Digest 인증
      return this.buildDigestAuthHeader(authInfo, config);
    } else {
      // Basic 인증
      const credentials = Buffer.from(`${authInfo.username}:${authInfo.password}`).toString('base64');
      return `Basic ${credentials}`;
    }
  }

  /**
   * Digest 인증 헤더 생성
   */
  private buildDigestAuthHeader(authInfo: DahuaAuthInfo, config: AxiosRequestConfig): string {
    const method = (config.method || 'GET').toUpperCase();
    const uri = config.url || '/';
    
    // cnonce 생성
    const cnonce = crypto.randomBytes(16).toString('hex');
    const nc = '00000001';
    
    // HA1 = MD5(username:realm:password)
    const ha1 = crypto.createHash('md5')
      .update(`${authInfo.username}:${authInfo.realm}:${authInfo.password}`)
      .digest('hex');
    
    // HA2 = MD5(method:uri)
    const ha2 = crypto.createHash('md5')
      .update(`${method}:${uri}`)
      .digest('hex');
    
    // response = MD5(HA1:nonce:nc:cnonce:qop:HA2)
    const response = crypto.createHash('md5')
      .update(`${ha1}:${authInfo.nonce}:${nc}:${cnonce}:${authInfo.qop}:${ha2}`)
      .digest('hex');
    
    return `Digest username="${authInfo.username}", realm="${authInfo.realm}", nonce="${authInfo.nonce}", uri="${uri}", algorithm=MD5, qop=${authInfo.qop}, nc=${nc}, cnonce="${cnonce}", response="${response}"`;
  }

  /**
   * RTMP 설정 백업
   */
  async backupRtmpConfig(cameraId: string, reason: string): Promise<RtmpConfigBackupDto | null> {
    try {
      const camera = this.cameras.get(cameraId);
      if (!camera) {
        throw new Error(`Camera ${cameraId} not found`);
      }

      this.logger.log(`Backing up RTMP config for camera ${cameraId}`);

      // 현재 RTMP 설정 가져오기
      const currentConfig = await this.getRtmpConfig(camera);
      
      // 백업 생성
      const backup: RtmpConfigBackupDto = {
        cameraId,
        originalConfig: currentConfig,
        backupTime: new Date(),
        backupReason: reason,
        restored: false,
      };

      this.configBackups.set(cameraId, backup);
      
      this.logger.log(`RTMP config backed up for camera ${cameraId}`);
      
      return backup;
      
    } catch (error) {
      this.logger.error(`Failed to backup RTMP config for camera ${cameraId}: ${error.message}`);
      return null;
    }
  }

  /**
   * RTMP 설정 가져오기
   */
  private async getRtmpConfig(camera: DahuaCameraInfoDto): Promise<DahuaRtmpConfigDto> {
    try {
      const client = this.httpClients.get(camera.cameraId);
      if (!client) {
        throw new Error('HTTP client not found');
      }

      // RTMP 설정 API 호출
      const response = await client.get('/cgi-bin/configManager.cgi?action=getConfig&name=RTMP_NVR');
      
      if (response.data && response.data.RTMP_NVR) {
        return this.parseRtmpConfig(response.data.RTMP_NVR);
      }
      
      throw new Error('Invalid RTMP config response');
      
    } catch (error) {
      this.logger.error(`Failed to get RTMP config for camera ${camera.cameraId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * RTMP 설정 파싱
   */
  private parseRtmpConfig(configData: any): DahuaRtmpConfigDto {
    const config = new DahuaRtmpConfigDto();
    
    try {
      // 기본 설정 파싱
      if (configData.Enable !== undefined) config.Enable = configData.Enable === 'true';
      if (configData.Address) config.Address = configData.Address;
      if (configData.Port) config.Port = parseInt(configData.Port);
      if (configData.StreamPath) config.StreamPath = configData.StreamPath;
      if (configData.Audio !== undefined) config.Audio = configData.Audio === 'true';
      if (configData.Video !== undefined) config.Video = configData.Video === 'true';
      if (configData.FrameRate) config.FrameRate = parseInt(configData.FrameRate);
      if (configData.BitRate) config.BitRate = parseInt(configData.BitRate);
      if (configData.Quality) config.Quality = configData.Quality;
      if (configData.GOP) config.GOP = parseInt(configData.GOP);
      if (configData.Profile) config.Profile = configData.Profile;
      
      // Main 스트림 설정 파싱
      if (configData.Main && Array.isArray(configData.Main)) {
        config.Main = configData.Main.map((main: any) => {
          const mainConfig = new DahuaRtmpMainConfig();
          if (main.Enable !== undefined) mainConfig.Enable = main.Enable === 'true';
          if (main.Url) mainConfig.Url = main.Url;
          if (main.StreamName) mainConfig.StreamName = main.StreamName;
          if (main.Resolution) mainConfig.Resolution = main.Resolution;
          if (main.FrameRate) mainConfig.FrameRate = parseInt(main.FrameRate);
          if (main.BitRate) mainConfig.BitRate = parseInt(main.BitRate);
          if (main.Quality) mainConfig.Quality = main.Quality;
          if (main.GOP) mainConfig.GOP = parseInt(main.GOP);
          if (main.Profile) mainConfig.Profile = main.Profile;
          return mainConfig;
        });
      }
      
      // Sub 스트림 설정 파싱
      if (configData.Sub && Array.isArray(configData.Sub)) {
        config.Sub = configData.Sub.map((sub: any) => {
          const subConfig = new DahuaRtmpSubConfig();
          if (sub.Enable !== undefined) subConfig.Enable = sub.Enable === 'true';
          if (sub.Url) subConfig.Url = sub.Url;
          if (sub.StreamName) subConfig.StreamName = sub.StreamName;
          if (sub.Resolution) subConfig.Resolution = sub.Resolution;
          if (sub.FrameRate) subConfig.FrameRate = parseInt(sub.FrameRate);
          if (sub.BitRate) subConfig.BitRate = parseInt(sub.BitRate);
          if (sub.Quality) subConfig.Quality = sub.Quality;
          if (sub.GOP) subConfig.GOP = parseInt(sub.GOP);
          if (sub.Profile) subConfig.Profile = sub.Profile;
          return subConfig;
        });
      }
      
    } catch (error) {
      this.logger.warn(`Failed to parse some RTMP config fields: ${error.message}`);
    }
    
    return config;
  }

  /**
   * RTMP 타깃 변경
   */
  async changeRtmpTarget(changeRequest: ChangeRtmpTargetDto): Promise<ChangeRtmpTargetResponseDto> {
    try {
      const camera = this.cameras.get(changeRequest.cameraId);
      if (!camera) {
        throw new Error(`Camera ${changeRequest.cameraId} not found`);
      }

      this.logger.log(`Changing RTMP target for camera ${changeRequest.cameraId} to ${changeRequest.newTarget.host}`);

      // 현재 설정 백업
      const backup = await this.backupRtmpConfig(
        changeRequest.cameraId, 
        `Target change: ${changeRequest.reason}`
      );

      if (!backup) {
        throw new Error('Failed to backup current RTMP config');
      }

      // 새 RTMP 설정 생성
      const newConfig = this.createRtmpConfigForTarget(changeRequest.newTarget, backup.originalConfig);
      
      // 카메라에 설정 적용
      await this.applyRtmpConfig(camera, newConfig);
      
      // 카메라 정보 업데이트
      const oldTarget = camera.currentRtmpTarget;
      camera.currentRtmpTarget = changeRequest.newTarget;
      camera.isOverlayActive = changeRequest.reason === 'overlay';
      camera.activeOverlayJobId = changeRequest.overlayJobId;
      
      // 변경 이력 기록
      this.recordTargetChange(changeRequest.cameraId, {
        oldTarget,
        newTarget: changeRequest.newTarget,
        reason: changeRequest.reason,
        changeTime: new Date(),
        overlayJobId: changeRequest.overlayJobId,
        duration: changeRequest.duration,
        revertAfterJob: changeRequest.revertAfterJob,
      });

      // 자동 복원 타이머 설정
      if (changeRequest.duration && changeRequest.duration > 0) {
        this.scheduleTargetRevert(changeRequest.cameraId, changeRequest.duration);
      }

      // 이벤트 발생
      this.eventEmitter.emit('rtmpTargetChanged', {
        cameraId: changeRequest.cameraId,
        oldTarget,
        newTarget: changeRequest.newTarget,
        reason: changeRequest.reason,
      });

      const response: ChangeRtmpTargetResponseDto = {
        success: true,
        message: 'RTMP target changed successfully',
        cameraId: changeRequest.cameraId,
        oldTarget,
        newTarget: changeRequest.newTarget,
        changeTime: new Date(),
      };

      if (changeRequest.duration && changeRequest.duration > 0) {
        response.estimatedRevertTime = new Date(Date.now() + changeRequest.duration * 1000);
      }

      this.logger.log(`RTMP target changed successfully for camera ${changeRequest.cameraId}`);
      
      return response;
      
    } catch (error) {
      this.logger.error(`Failed to change RTMP target for camera ${changeRequest.cameraId}: ${error.message}`);
      
      return {
        success: false,
        message: `Failed to change RTMP target: ${error.message}`,
        cameraId: changeRequest.cameraId,
        oldTarget: { type: 'custom', host: '', port: 1935, app: '', streamKey: '', fullUrl: '' },
        newTarget: changeRequest.newTarget,
        changeTime: new Date(),
      };
    }
  }

  /**
   * 새 타깃을 위한 RTMP 설정 생성
   */
  private createRtmpConfigForTarget(
    newTarget: RtmpTargetDto, 
    originalConfig: DahuaRtmpConfigDto
  ): DahuaRtmpConfigDto {
    const newConfig = new DahuaRtmpConfigDto();
    
    // 기본 설정 복사
    Object.assign(newConfig, originalConfig);
    
    // 새 타깃으로 업데이트
    newConfig.Enable = true;
    newConfig.Address = newTarget.host;
    newConfig.Port = newTarget.port;
    newConfig.StreamPath = `${newTarget.app}/${newTarget.streamKey}`;
    
    // Main 스트림 설정 업데이트
    if (newConfig.Main.length > 0) {
      newConfig.Main[0].Enable = true;
      newConfig.Main[0].Url = newTarget.fullUrl;
      newConfig.Main[0].StreamName = newTarget.streamKey;
    }
    
    return newConfig;
  }

  /**
   * RTMP 설정 적용
   */
  private async applyRtmpConfig(camera: DahuaCameraInfoDto, config: DahuaRtmpConfigDto): Promise<void> {
    try {
      const client = this.httpClients.get(camera.cameraId);
      if (!client) {
        throw new Error('HTTP client not found');
      }

      // 설정 데이터 준비
      const configData = {
        RTMP_NVR: {
          Enable: config.Enable ? 'true' : 'false',
          Address: config.Address,
          Port: config.Port.toString(),
          StreamPath: config.StreamPath,
          Audio: config.Audio ? 'true' : 'false',
          Video: config.Video ? 'true' : 'false',
          FrameRate: config.FrameRate.toString(),
          BitRate: config.BitRate.toString(),
          Quality: config.Quality,
          GOP: config.GOP.toString(),
          Profile: config.Profile,
          Main: config.Main.map(main => ({
            Enable: main.Enable ? 'true' : 'false',
            Url: main.Url,
            StreamName: main.StreamName,
            Resolution: main.Resolution,
            FrameRate: main.FrameRate.toString(),
            BitRate: main.BitRate.toString(),
            Quality: main.Quality,
            GOP: main.GOP.toString(),
            Profile: main.Profile,
          })),
          Sub: config.Sub.map(sub => ({
            Enable: sub.Enable ? 'true' : 'false',
            Url: sub.Url,
            StreamName: sub.StreamName,
            Resolution: sub.Resolution,
            FrameRate: sub.FrameRate.toString(),
            BitRate: sub.BitRate.toString(),
            Quality: sub.Quality,
            GOP: sub.GOP.toString(),
            Profile: sub.Profile,
          })),
        },
      };

      // 설정 적용 API 호출
      const response = await client.post('/cgi-bin/configManager.cgi?action=setConfig', configData);
      
      if (response.data && response.data.result !== 0) {
        throw new Error(`Failed to apply RTMP config: ${response.data.result}`);
      }
      
      this.logger.log(`RTMP config applied successfully for camera ${camera.cameraId}`);
      
    } catch (error) {
      this.logger.error(`Failed to apply RTMP config for camera ${camera.cameraId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * 타깃 변경 이력 기록
   */
  private recordTargetChange(cameraId: string, changeInfo: any): void {
    if (!this.targetChangeHistory.has(cameraId)) {
      this.targetChangeHistory.set(cameraId, []);
    }
    
    this.targetChangeHistory.get(cameraId)!.push(changeInfo);
    
    // 최근 100개만 유지
    const history = this.targetChangeHistory.get(cameraId)!;
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }
  }

  /**
   * 자동 복원 타이머 설정
   */
  private scheduleTargetRevert(cameraId: string, durationSeconds: number): void {
    setTimeout(async () => {
      try {
        await this.revertToDefaultTarget(cameraId, 'Automatic revert after timeout');
      } catch (error) {
        this.logger.error(`Failed to automatically revert target for camera ${cameraId}: ${error.message}`);
      }
    }, durationSeconds * 1000);
  }

  /**
   * 기본 타깃으로 복원
   */
  async revertToDefaultTarget(cameraId: string, reason: string): Promise<boolean> {
    try {
      const camera = this.cameras.get(cameraId);
      if (!camera) {
        throw new Error(`Camera ${cameraId} not found`);
      }

      this.logger.log(`Reverting RTMP target for camera ${cameraId} to default`);

      // 백업된 설정 복원
      const backup = this.configBackups.get(cameraId);
      if (!backup) {
        throw new Error('No backup config found');
      }

      // 원래 설정 적용
      await this.applyRtmpConfig(camera, backup.originalConfig);
      
      // 카메라 정보 업데이트
      camera.currentRtmpTarget = camera.defaultRtmpTarget;
      camera.isOverlayActive = false;
      camera.activeOverlayJobId = undefined;
      
      // 백업 상태 업데이트
      backup.restored = true;
      backup.restoreTime = new Date();
      
      // 이벤트 발생
      this.eventEmitter.emit('rtmpTargetReverted', {
        cameraId,
        target: camera.defaultRtmpTarget,
        reason,
      });

      this.logger.log(`RTMP target reverted successfully for camera ${cameraId}`);
      
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to revert RTMP target for camera ${cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 오버레이 작업 완료 시 타깃 복원
   */
  async revertTargetAfterOverlayJob(cameraId: string, overlayJobId: string): Promise<boolean> {
    try {
      const camera = this.cameras.get(cameraId);
      if (!camera) {
        throw new Error(`Camera ${cameraId} not found`);
      }

      // 해당 오버레이 작업이 활성 상태인지 확인
      if (camera.activeOverlayJobId !== overlayJobId) {
        this.logger.warn(`Camera ${cameraId} is not processing overlay job ${overlayJobId}`);
        return false;
      }

      return await this.revertToDefaultTarget(cameraId, 'Overlay job completed');
      
    } catch (error) {
      this.logger.error(`Failed to revert target after overlay job for camera ${cameraId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 카메라 모니터링 시작
   */
  private startCameraMonitoring(): void {
    setInterval(() => {
      this.monitorCameras();
    }, 30000); // 30초마다 체크
  }

  /**
   * 카메라 상태 모니터링
   */
  private async monitorCameras(): Promise<void> {
    for (const [cameraId, camera] of this.cameras) {
      try {
        // 카메라 연결 상태 확인
        const isOnline = await this.checkCameraOnline(camera);
        
        if (!isOnline && camera.isOverlayActive) {
          this.logger.warn(`Camera ${cameraId} is offline but has active overlay, reverting target`);
          await this.revertToDefaultTarget(cameraId, 'Camera offline');
        }
        
      } catch (error) {
        this.logger.error(`Failed to monitor camera ${cameraId}: ${error.message}`);
      }
    }
  }

  /**
   * 카메라 온라인 상태 확인
   */
  private async checkCameraOnline(camera: DahuaCameraInfoDto): Promise<boolean> {
    try {
      const client = this.httpClients.get(camera.cameraId);
      if (!client) return false;

      const response = await client.get('/cgi-bin/global.cgi?action=getCurrentTime', {
        timeout: 5000,
      });
      
      return response.status === 200;
      
    } catch (error) {
      return false;
    }
  }

  /**
   * 카메라 정보 조회
   */
  getCamera(cameraId: string): DahuaCameraInfoDto | undefined {
    return this.cameras.get(cameraId);
  }

  /**
   * 모든 카메라 조회
   */
  getAllCameras(): DahuaCameraInfoDto[] {
    return Array.from(this.cameras.values());
  }

  /**
   * RTMP 타깃 변경 이력 조회
   */
  getTargetChangeHistory(cameraId: string): any[] {
    return this.targetChangeHistory.get(cameraId) || [];
  }

  /**
   * 백업된 설정 조회
   */
  getConfigBackup(cameraId: string): RtmpConfigBackupDto | undefined {
    return this.configBackups.get(cameraId);
  }

  /**
   * 이벤트 리스너 등록
   */
  on(event: string, listener: (...args: any[]) => void): void {
    this.eventEmitter.on(event, listener);
  }

  /**
   * 이벤트 리스너 제거
   */
  off(event: string, listener: (...args: any[]) => void): void {
    this.eventEmitter.off(event, listener);
  }

  /**
   * 서비스 상태 조회
   */
  getServiceStatus(): any {
    return {
      totalCameras: this.cameras.size,
      onlineCameras: Array.from(this.cameras.values()).filter(c => !c.isOverlayActive).length,
      overlayActiveCameras: Array.from(this.cameras.values()).filter(c => c.isOverlayActive).length,
      totalBackups: this.configBackups.size,
      totalTargetChanges: Array.from(this.targetChangeHistory.values()).reduce((sum, history) => sum + history.length, 0),
    };
  }
}
