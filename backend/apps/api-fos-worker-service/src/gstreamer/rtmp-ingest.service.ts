/**
 * RTMP 수신기(ingest) 서비스
 * 
 * 카메라의 RTMP 푸시를 받아서 로컬 RTMP 서버로 변환
 * - MediaMTX 또는 nginx-rtmp를 사용한 경량 RTMP 서버
 * - 카메라 연결 관리 및 상태 모니터링
 * - GStreamer 파이프라인과의 연동
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as fs from 'fs';
import * as path from 'path';

/**
 * RTMP 수신기 상태
 */
export enum IngestState {
  STOPPED = 'stopped',
  STARTING = 'starting',
  RUNNING = 'running',
  ERROR = 'error',
}

/**
 * RTMP 카메라 연결 정보
 */
export interface RtmpCamera {
  id: string;
  name: string;
  streamKey: string;
  rtmpUrl: string;
  isConnected: boolean;
  lastSeen: Date;
  bitrate: number;
  resolution: string;
  framerate: number;
}

/**
 * RTMP 수신기 설정
 */
export interface RtmpIngestConfig {
  port: number;
  rtmpPort: number;
  hlsPort: number;
  maxConnections: number;
  mediaMtxConfigPath: string;
  enableHls: boolean;
  enableWebRTC: boolean;
}

@Injectable()
export class RtmpIngestService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RtmpIngestService.name);
  private readonly eventEmitter = new EventEmitter();
  
  private state: IngestState = IngestState.STOPPED;
  private mediaMtxProcess?: ChildProcess;
  private cameras: Map<string, RtmpCamera> = new Map();
  private config: RtmpIngestConfig;
  
  // MediaMTX 설정 파일 경로
  private readonly mediaMtxConfigPath: string;
  private readonly mediaMtxBinary: string = 'mediamtx';

  constructor(private configService: ConfigService) {
    this.config = {
      port: this.configService.get<number>('rtmp.port') || 1935,
      rtmpPort: this.configService.get<number>('rtmp.rtmpPort') || 1935,
      hlsPort: this.configService.get<number>('rtmp.hlsPort') || 8080,
      maxConnections: this.configService.get<number>('rtmp.maxConnections') || 10,
      mediaMtxConfigPath: this.configService.get<string>('rtmp.mediaMtxConfigPath') || './mediamtx.yml',
      enableHls: this.configService.get<boolean>('rtmp.enableHls') || true,
      enableWebRTC: this.configService.get<boolean>('rtmp.enableWebRTC') || false,
    };
    
    this.mediaMtxConfigPath = this.config.mediaMtxConfigPath;
  }

  /**
   * 모듈 초기화
   */
  async onModuleInit() {
    this.logger.log('Initializing RTMP ingest service...');
    
    // MediaMTX 설정 파일 생성
    await this.createMediaMtxConfig();
    
    // RTMP 수신기 시작
    await this.startIngest();
    
    this.logger.log('RTMP ingest service initialized');
  }

  /**
   * 모듈 종료
   */
  async onModuleDestroy() {
    this.logger.log('Shutting down RTMP ingest service...');
    
    await this.stopIngest();
    this.logger.log('RTMP ingest service shutdown complete');
  }

  /**
   * MediaMTX 설정 파일 생성
   */
  private async createMediaMtxConfig(): Promise<void> {
    const config = {
      logLevel: 'info',
      logDestinations: ['stdout'],
      
      rtmp: {
        port: this.config.rtmpPort,
        readBufferCount: 512,
        readBufferSize: 4096,
      },
      
      hls: this.config.enableHls ? {
        port: this.config.hlsPort,
        segmentCount: 7,
        segmentDuration: 1,
        segmentMaxSize: 50 * 1024 * 1024, // 50MB
        allowOrigin: '*',
      } : false,
      
      webrtc: this.config.enableWebRTC ? {
        port: this.config.hlsPort + 1,
        enable: true,
      } : false,
      
      paths: {
        all: {
          readUser: '',
          readPass: '',
          publishUser: '',
          publishPass: '',
          readIPs: [],
          publishIPs: [],
          runOnDemand: '',
          runOnDemandRestart: false,
          runOnPublish: '',
          runOnPublishRestart: false,
          runOnUnPublish: '',
          runOnRead: '',
          runOnReadRestart: false,
          runOnUnRead: '',
          runOnRecordSegmentComplete: '',
          runOnRecordSegmentCompleteRestart: false,
        },
      },
      
      api: {
        port: this.config.hlsPort + 2,
        enable: true,
      },
      
      metrics: {
        enable: true,
        port: this.config.hlsPort + 3,
      },
    };

    try {
      const configDir = path.dirname(this.mediaMtxConfigPath);
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }
      
      fs.writeFileSync(this.mediaMtxConfigPath, JSON.stringify(config, null, 2));
      this.logger.log(`MediaMTX config created at ${this.mediaMtxConfigPath}`);
    } catch (error) {
      this.logger.error(`Failed to create MediaMTX config: ${error.message}`);
      throw error;
    }
  }

  /**
   * RTMP 수신기 시작
   */
  async startIngest(): Promise<void> {
    if (this.state === IngestState.RUNNING) {
      this.logger.warn('RTMP ingest is already running');
      return;
    }

    try {
      this.state = IngestState.STARTING;
      this.logger.log('Starting RTMP ingest with MediaMTX...');

      // MediaMTX 프로세스 시작
      this.mediaMtxProcess = spawn(this.mediaMtxBinary, [this.mediaMtxConfigPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env },
      });

      // 프로세스 이벤트 처리
      this.mediaMtxProcess.stdout.on('data', (data) => {
        const output = data.toString();
        this.logger.debug(`MediaMTX stdout: ${output}`);
        this.parseMediaMtxOutput(output);
      });

      this.mediaMtxProcess.stderr.on('data', (data) => {
        const output = data.toString();
        this.logger.debug(`MediaMTX stderr: ${output}`);
        this.parseMediaMtxOutput(output);
      });

      this.mediaMtxProcess.on('close', (code) => {
        this.logger.log(`MediaMTX process closed with code ${code}`);
        this.handleMediaMtxClose(code);
      });

      this.mediaMtxProcess.on('error', (error) => {
        this.logger.error(`MediaMTX process error: ${error.message}`);
        this.handleMediaMtxError(error);
      });

      // 시작 대기
      await this.waitForIngestReady();
      
      this.state = IngestState.RUNNING;
      this.logger.log(`RTMP ingest started successfully on port ${this.config.rtmpPort}`);
      
    } catch (error) {
      this.state = IngestState.ERROR;
      this.logger.error(`Failed to start RTMP ingest: ${error.message}`);
      throw error;
    }
  }

  /**
   * RTMP 수신기 준비 대기
   */
  private async waitForIngestReady(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('RTMP ingest startup timeout'));
      }, 10000); // 10초 타임아웃

      const checkReady = () => {
        if (this.state === IngestState.RUNNING) {
          clearTimeout(timeout);
          resolve();
        } else if (this.state === IngestState.ERROR) {
          clearTimeout(timeout);
          reject(new Error('RTMP ingest failed to start'));
        } else {
          setTimeout(checkReady, 500);
        }
      };

      checkReady();
    });
  }

  /**
   * MediaMTX 출력 파싱
   */
  private parseMediaMtxOutput(output: string): void {
    // 카메라 연결 감지
    if (output.includes('publisher connected')) {
      this.handleCameraConnected(output);
    } else if (output.includes('publisher disconnected')) {
      this.handleCameraDisconnected(output);
    } else if (output.includes('reader connected')) {
      this.handleViewerConnected(output);
    } else if (output.includes('reader disconnected')) {
      this.handleViewerDisconnected(output);
    }
  }

  /**
   * 카메라 연결 처리
   */
  private handleCameraConnected(output: string): void {
    // MediaMTX 로그에서 스트림 키 추출
    const match = output.match(/publisher connected.*?path=([^\s]+)/);
    if (match) {
      const streamKey = match[1];
      const cameraId = `camera_${Date.now()}`;
      
      const camera: RtmpCamera = {
        id: cameraId,
        name: `Camera ${cameraId}`,
        streamKey,
        rtmpUrl: `rtmp://localhost:${this.config.rtmpPort}/${streamKey}`,
        isConnected: true,
        lastSeen: new Date(),
        bitrate: 0,
        resolution: 'unknown',
        framerate: 0,
      };
      
      this.cameras.set(cameraId, camera);
      this.logger.log(`Camera connected: ${streamKey}`);
      
      // 이벤트 발생
      this.eventEmitter.emit('cameraConnected', camera);
    }
  }

  /**
   * 카메라 연결 해제 처리
   */
  private handleCameraDisconnected(output: string): void {
    const match = output.match(/publisher disconnected.*?path=([^\s]+)/);
    if (match) {
      const streamKey = match[1];
      
      // 해당 스트림 키를 가진 카메라 찾기
      for (const [id, camera] of this.cameras) {
        if (camera.streamKey === streamKey) {
          camera.isConnected = false;
          this.logger.log(`Camera disconnected: ${streamKey}`);
          
          // 이벤트 발생
          this.eventEmitter.emit('cameraDisconnected', camera);
          break;
        }
      }
    }
  }

  /**
   * 뷰어 연결 처리
   */
  private handleViewerConnected(output: string): void {
    this.logger.debug(`Viewer connected: ${output}`);
  }

  /**
   * 뷰어 연결 해제 처리
   */
  private handleViewerDisconnected(output: string): void {
    this.logger.debug(`Viewer disconnected: ${output}`);
  }

  /**
   * MediaMTX 프로세스 종료 처리
   */
  private handleMediaMtxClose(code: number): void {
    if (code === 0) {
      this.state = IngestState.STOPPED;
      this.logger.log('MediaMTX stopped normally');
    } else {
      this.state = IngestState.ERROR;
      this.logger.error(`MediaMTX exited with code ${code}`);
    }
  }

  /**
   * MediaMTX 프로세스 오류 처리
   */
  private handleMediaMtxError(error: Error): void {
    this.state = IngestState.ERROR;
    this.logger.error(`MediaMTX error: ${error.message}`);
  }

  /**
   * RTMP 수신기 정지
   */
  async stopIngest(): Promise<void> {
    if (this.state === IngestState.STOPPED) {
      return;
    }

    try {
      this.state = IngestState.STOPPED;
      
      if (this.mediaMtxProcess) {
        this.mediaMtxProcess.kill('SIGTERM');
        
        // 강제 종료를 위한 타임아웃
        setTimeout(() => {
          if (this.mediaMtxProcess && this.state !== IngestState.STOPPED) {
            this.mediaMtxProcess.kill('SIGKILL');
          }
        }, 5000);
      }
      
      this.logger.log('RTMP ingest stopped');
    } catch (error) {
      this.logger.error(`Failed to stop RTMP ingest: ${error.message}`);
      throw error;
    }
  }

  /**
   * 카메라 연결 정보 조회
   */
  getCamera(id: string): RtmpCamera | undefined {
    return this.cameras.get(id);
  }

  /**
   * 모든 카메라 조회
   */
  getAllCameras(): RtmpCamera[] {
    return Array.from(this.cameras.values());
  }

  /**
   * 연결된 카메라 조회
   */
  getConnectedCameras(): RtmpCamera[] {
    return Array.from(this.cameras.values()).filter(camera => camera.isConnected);
  }

  /**
   * RTMP URL 생성
   */
  getRtmpUrl(streamKey: string): string {
    return `rtmp://localhost:${this.config.rtmpPort}/${streamKey}`;
  }

  /**
   * HLS URL 생성
   */
  getHlsUrl(streamKey: string): string {
    return `http://localhost:${this.config.hlsPort}/${streamKey}/index.m3u8`;
  }

  /**
   * WebRTC URL 생성
   */
  getWebRtcUrl(streamKey: string): string {
    return `webrtc://localhost:${this.config.hlsPort + 1}/${streamKey}`;
  }

  /**
   * 서비스 상태 조회
   */
  getStatus(): any {
    return {
      state: this.state,
      port: this.config.rtmpPort,
      hlsPort: this.config.hlsPort,
      webRtcPort: this.config.hlsPort + 1,
      apiPort: this.config.hlsPort + 2,
      metricsPort: this.config.hlsPort + 3,
      totalCameras: this.cameras.size,
      connectedCameras: this.getConnectedCameras().length,
      cameras: this.getAllCameras(),
    };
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
}
