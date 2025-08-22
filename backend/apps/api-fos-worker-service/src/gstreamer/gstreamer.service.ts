/**
 * GStreamer 서비스
 * 
 * GStreamer/FFmpeg 프로세스 실행 및 관리
 * - child_process spawn을 통한 프로세스 실행
 * - 파이프라인 preset 관리 (CPU x264, GPU NVENC)
 * - 재시작 정책 및 장애 복구
 * - 헬스 모니터링 및 메트릭 수집
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as os from 'os';
import * as path from 'path';

/**
 * GStreamer 파이프라인 상태
 */
export enum PipelineState {
  STOPPED = 'stopped',
  STARTING = 'starting',
  RUNNING = 'running',
  PAUSED = 'paused',
  ERROR = 'error',
  RESTARTING = 'restarting',
}

/**
 * GStreamer 파이프라인 정보
 */
export interface GStreamerPipeline {
  id: string;
  name: string;
  state: PipelineState;
  process?: ChildProcess;
  config: PipelineConfig;
  startTime?: Date;
  restartCount: number;
  lastError?: string;
  metrics: PipelineMetrics;
  healthCheck: HealthCheck;
}

/**
 * 파이프라인 설정
 */
export interface PipelineConfig {
  input: {
    type: 'rtmp' | 'rtsp' | 'udp' | 'file' | 'http';
    url: string;
    format: string;
    resolution: string;
    framerate: number;
    bitrate: number;
  };
  output: {
    type: 'rtmp' | 'udp' | 'file' | 'http';
    url: string;
    format: string;
    resolution: string;
    framerate: number;
    bitrate: number;
    codec: string;
  };
  overlays: OverlayConfig[];
  filters?: string[];
  maxRestarts: number;
  restartDelay: number;
}

/**
 * 오버레이 설정
 */
export interface OverlayConfig {
  type: string;
  position: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  properties: Record<string, any>;
}

/**
 * 파이프라인 메트릭
 */
export interface PipelineMetrics {
  fps: number;
  bitrate: number;
  latency: number;
  droppedFrames: number;
  cpuUsage: number;
  memoryUsage: number;
  networkUsage: number;
  lastUpdated: Date;
}

/**
 * 헬스 체크 정보
 */
export interface HealthCheck {
  isHealthy: boolean;
  lastCheck: Date;
  errorCount: number;
  warningCount: number;
  uptime: number;
}

/**
 * GStreamer 파이프라인 preset
 */
export interface PipelinePreset {
  name: string;
  description: string;
  config: PipelineConfig;
  gstreamerCommand: string;
  ffmpegCommand: string;
}

@Injectable()
export class GStreamerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GStreamerService.name);
  private readonly eventEmitter = new EventEmitter();
  
  // ===== 파이프라인 관리 =====
  private pipelines: Map<string, GStreamerPipeline> = new Map();
  private maxConcurrentPipelines: number;
  private pipelinePresets: Map<string, PipelinePreset> = new Map();
  
  // ===== 시스템 정보 =====
  private isNvidiaGpuAvailable: boolean = false;
  private cpuCores: number = os.cpus().length;
  
  // ===== RTMP 수신기 =====
  private rtmpIngestProcess?: ChildProcess;
  private rtmpIngestState: 'stopped' | 'starting' | 'running' | 'error' = 'stopped';
  private rtmpIngestPort: number = 1935;
  private rtmpCameras: Map<string, any> = new Map();
  
  // ===== 메트릭 수집 =====
  private metricsInterval: NodeJS.Timeout;
  private healthCheckInterval: NodeJS.Timeout;

  constructor(private configService: ConfigService) {
    this.maxConcurrentPipelines = this.configService.get<number>('environment.maxConcurrentPipelines') || 4;
    this.initializePresets();
    this.checkNvidiaGpu();
  }

  /**
   * 모듈 초기화
   */
  async onModuleInit() {
    this.logger.log('Initializing GStreamer service...');
    
    // RTMP 수신기 시작
    await this.startRtmpIngest();
    
    // 정기적인 메트릭 수집 시작
    this.startMetricsCollection();
    
    // 정기적인 헬스 체크 시작
    this.startHealthCheck();
    
    this.logger.log(`GStreamer service initialized. Max pipelines: ${this.maxConcurrentPipelines}`);
  }

  /**
   * 모듈 종료
   */
  async onModuleDestroy() {
    this.logger.log('Shutting down GStreamer service...');
    
    // RTMP 수신기 정지
    await this.stopRtmpIngest();
    
    // 모든 파이프라인 정지
    await this.stopAllPipelines();
    
    // 타이머 정리
    if (this.metricsInterval) {
      clearInterval(this.metricsInterval);
    }
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    
    this.logger.log('GStreamer service shutdown complete');
  }

  /**
   * 파이프라인 preset 초기화
   */
  private initializePresets(): void {
    // CPU x264 preset
    this.pipelinePresets.set('cpu-x264', {
      name: 'cpu-x264',
      description: 'CPU 기반 H.264 인코딩 파이프라인',
      config: {
        input: {
          type: 'rtmp',
          url: 'rtmp://input/stream',
          format: 'h264',
          resolution: '1920x1080',
          framerate: 30,
          bitrate: 5000000,
        },
        output: {
          type: 'rtmp',
          url: 'rtmp://output/stream',
          format: 'h264',
          resolution: '1920x1080',
          framerate: 30,
          bitrate: 5000000,
          codec: 'x264',
        },
        overlays: [],
        maxRestarts: 3,
        restartDelay: 5000,
      },
      gstreamerCommand: 'gst-launch-1.0',
      ffmpegCommand: 'ffmpeg',
    });

    // GPU NVENC preset
    this.pipelinePresets.set('gpu-nvenc', {
      name: 'gpu-nvenc',
      description: 'NVIDIA GPU 기반 H.264 인코딩 파이프라인',
      config: {
        input: {
          type: 'rtmp',
          url: 'rtmp://input/stream',
          format: 'h264',
          resolution: '1920x1080',
          framerate: 30,
          bitrate: 5000000,
        },
        output: {
          type: 'rtmp',
          url: 'rtmp://output/stream',
          format: 'h264',
          resolution: '1920x1080',
          framerate: 30,
          bitrate: 5000000,
          codec: 'nvenc',
        },
        overlays: [],
        maxRestarts: 3,
        restartDelay: 5000,
      },
      gstreamerCommand: 'gst-launch-1.0',
      ffmpegCommand: 'ffmpeg',
    });
  }

  /**
   * NVIDIA GPU 사용 가능 여부 확인
   */
  private async checkNvidiaGpu(): Promise<void> {
    try {
      const nvidiaSmi = spawn('nvidia-smi', ['--query-gpu=name', '--format=csv,noheader,nounits']);
      
      nvidiaSmi.on('close', (code) => {
        this.isNvidiaGpuAvailable = code === 0;
        this.logger.log(`NVIDIA GPU available: ${this.isNvidiaGpuAvailable}`);
      });
      
      nvidiaSmi.on('error', () => {
        this.isNvidiaGpuAvailable = false;
        this.logger.log('NVIDIA GPU not available');
      });
    } catch (error) {
      this.isNvidiaGpuAvailable = false;
      this.logger.log('NVIDIA GPU check failed');
    }
  }

  /**
   * RTMP 수신기 시작
   */
  private async startRtmpIngest(): Promise<void> {
    try {
      this.rtmpIngestState = 'starting';
      this.logger.log('Starting RTMP ingest with MediaMTX...');

      // MediaMTX 프로세스 시작
      this.rtmpIngestProcess = spawn('mediamtx', ['--config', './mediamtx.yml'], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env },
      });

      // 프로세스 이벤트 처리
      this.rtmpIngestProcess.stdout.on('data', (data) => {
        const output = data.toString();
        this.logger.debug(`MediaMTX stdout: ${output}`);
        this.parseRtmpIngestOutput(output);
      });

      this.rtmpIngestProcess.stderr.on('data', (data) => {
        const output = data.toString();
        this.logger.debug(`MediaMTX stderr: ${output}`);
        this.parseRtmpIngestOutput(output);
      });

      this.rtmpIngestProcess.on('close', (code) => {
        this.logger.log(`MediaMTX process closed with code ${code}`);
        this.rtmpIngestState = code === 0 ? 'stopped' : 'error';
      });

      this.rtmpIngestProcess.on('error', (error) => {
        this.logger.error(`MediaMTX process error: ${error.message}`);
        this.rtmpIngestState = 'error';
      });

      // 시작 대기
      await this.waitForRtmpIngestReady();
      
      this.rtmpIngestState = 'running';
      this.logger.log(`RTMP ingest started successfully on port ${this.rtmpIngestPort}`);
      
    } catch (error) {
      this.rtmpIngestState = 'error';
      this.logger.error(`Failed to start RTMP ingest: ${error.message}`);
      // RTMP 수신기 실패해도 GStreamer 서비스는 계속 실행
    }
  }

  /**
   * RTMP 수신기 준비 대기
   */
  private async waitForRtmpIngestReady(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('RTMP ingest startup timeout'));
      }, 10000); // 10초 타임아웃

      const checkReady = () => {
        if (this.rtmpIngestState === 'running') {
          clearTimeout(timeout);
          resolve();
        } else if (this.rtmpIngestState === 'error') {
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
   * RTMP 수신기 출력 파싱
   */
  private parseRtmpIngestOutput(output: string): void {
    // 카메라 연결 감지
    if (output.includes('publisher connected')) {
      this.handleRtmpCameraConnected(output);
    } else if (output.includes('publisher disconnected')) {
      this.handleRtmpCameraDisconnected(output);
    }
  }

  /**
   * RTMP 카메라 연결 처리
   */
  private handleRtmpCameraConnected(output: string): void {
    const match = output.match(/publisher connected.*?path=([^\s]+)/);
    if (match) {
      const streamKey = match[1];
      const cameraId = `rtmp_${Date.now()}`;
      
      this.rtmpCameras.set(cameraId, {
        id: cameraId,
        streamKey,
        rtmpUrl: `rtmp://localhost:${this.rtmpIngestPort}/${streamKey}`,
        isConnected: true,
        lastSeen: new Date(),
      });
      
      this.logger.log(`RTMP camera connected: ${streamKey}`);
    }
  }

  /**
   * RTMP 카메라 연결 해제 처리
   */
  private handleRtmpCameraDisconnected(output: string): void {
    const match = output.match(/publisher disconnected.*?path=([^\s]+)/);
    if (match) {
      const streamKey = match[1];
      
      for (const [id, camera] of this.rtmpCameras) {
        if (camera.streamKey === streamKey) {
          camera.isConnected = false;
          this.logger.log(`RTMP camera disconnected: ${streamKey}`);
          break;
        }
      }
    }
  }

  /**
   * RTMP 수신기 정지
   */
  private async stopRtmpIngest(): Promise<void> {
    if (this.rtmpIngestState === 'stopped') {
      return;
    }

    try {
      this.rtmpIngestState = 'stopped';
      
      if (this.rtmpIngestProcess) {
        this.rtmpIngestProcess.kill('SIGTERM');
        
        // 강제 종료를 위한 타임아웃
        setTimeout(() => {
          if (this.rtmpIngestProcess && this.rtmpIngestState !== 'stopped') {
            this.rtmpIngestProcess.kill('SIGKILL');
          }
        }, 5000);
      }
      
      this.logger.log('RTMP ingest stopped');
    } catch (error) {
      this.logger.error(`Failed to stop RTMP ingest: ${error.message}`);
    }
  }

  /**
   * 파이프라인 생성 및 시작
   */
  async createPipeline(
    id: string,
    name: string,
    presetName: string,
    customConfig?: Partial<PipelineConfig>
  ): Promise<GStreamerPipeline> {
    // 동시 파이프라인 수 제한 확인
    if (this.pipelines.size >= this.maxConcurrentPipelines) {
      throw new Error(`Maximum concurrent pipelines (${this.maxConcurrentPipelines}) reached`);
    }

    // preset 확인
    const preset = this.pipelinePresets.get(presetName);
    if (!preset) {
      throw new Error(`Pipeline preset '${presetName}' not found`);
    }

    // GPU preset 사용 시 GPU 가용성 확인
    if (presetName === 'gpu-nvenc' && !this.isNvidiaGpuAvailable) {
      throw new Error('NVIDIA GPU not available for NVENC encoding');
    }

    // 파이프라인 생성
    const pipeline: GStreamerPipeline = {
      id,
      name,
      state: PipelineState.STOPPED,
      config: { ...preset.config, ...customConfig },
      restartCount: 0,
      metrics: {
        fps: 0,
        bitrate: 0,
        latency: 0,
        droppedFrames: 0,
        cpuUsage: 0,
        memoryUsage: 0,
        networkUsage: 0,
        lastUpdated: new Date(),
      },
      healthCheck: {
        isHealthy: true,
        lastCheck: new Date(),
        errorCount: 0,
        warningCount: 0,
        uptime: 0,
      },
    };

    this.pipelines.set(id, pipeline);
    this.logger.log(`Pipeline ${id} created with preset ${presetName}`);

    // 파이프라인 시작
    await this.startPipeline(id);
    
    return pipeline;
  }

  /**
   * 파이프라인 시작
   */
  async startPipeline(id: string): Promise<void> {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) {
      throw new Error(`Pipeline ${id} not found`);
    }

    if (pipeline.state === PipelineState.RUNNING) {
      this.logger.warn(`Pipeline ${id} is already running`);
      return;
    }

    try {
      pipeline.state = PipelineState.STARTING;
      pipeline.startTime = new Date();

      // GStreamer 파이프라인 실행
      const gstCommand = this.buildGStreamerCommand(pipeline);
      const childProcess = spawn('gst-launch-1.0', gstCommand.split(' '), {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env, GST_DEBUG: '2' },
      });

      pipeline.process = childProcess;

      // 프로세스 이벤트 처리
      childProcess.stdout.on('data', (data) => {
        this.logger.debug(`Pipeline ${id} stdout: ${data.toString()}`);
      });

      childProcess.stderr.on('data', (data) => {
        this.logger.debug(`Pipeline ${id} stderr: ${data.toString()}`);
      });

      childProcess.on('close', (code) => {
        this.logger.log(`Pipeline ${id} process closed with code ${code}`);
        this.handlePipelineClose(id, code);
      });

      childProcess.on('error', (error) => {
        this.logger.error(`Pipeline ${id} process error: ${error.message}`);
        this.handlePipelineError(id, error);
      });

      // 파이프라인 상태 업데이트
      setTimeout(() => {
        if (pipeline.state === PipelineState.STARTING) {
          pipeline.state = PipelineState.RUNNING;
          this.logger.log(`Pipeline ${id} started successfully`);
        }
      }, 2000);

    } catch (error) {
      pipeline.state = PipelineState.ERROR;
      pipeline.lastError = error.message;
      this.logger.error(`Failed to start pipeline ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * GStreamer 명령어 생성
   */
  private buildGStreamerCommand(pipeline: GStreamerPipeline): string {
    const { config } = pipeline;
    
    let command = '';
    
    // 입력 소스 (RTMP 풀 방식)
    if (config.input.type === 'rtmp') {
      command += `rtmpsrc location=${config.input.url} ! `;
      command += `flvdemux name=demuxer ! `;
      command += `queue ! `;
    } else if (config.input.type === 'rtsp') {
      command += `rtspsrc location=${config.input.url} ! `;
      command += `rtph264depay ! `;
    } else if (config.input.type === 'udp') {
      command += `udpsrc port=${config.input.url.split(':')[1] || '5000'} ! `;
      command += `rtph264depay ! `;
    } else if (config.input.type === 'file') {
      command += `filesrc location=${config.input.url} ! `;
      command += `decodebin ! `;
    }
    
    // H.264 스트림 처리
    if (config.input.type === 'rtmp') {
      // RTMP는 flvdemux에서 나온 raw video stream
      command += `videoconvert ! `;
    } else {
      // RTSP/UDP는 h264parse 필요
      command += `h264parse ! avdec_h264 ! `;
    }
    
    // 오버레이 처리
    if (config.overlays.length > 0) {
      command += this.buildOverlayChain(config.overlays);
    }
    
    // 인코더
    if (config.output.codec === 'nvenc') {
      command += `nvenc ! `;
    } else {
      command += `x264enc ! `;
    }
    
    // 출력
    command += `h264parse ! flvmux ! rtmpsink location=${config.output.url}`;
    
    return command;
  }

  /**
   * 오버레이 체인 생성
   */
  private buildOverlayChain(overlays: OverlayConfig[]): string {
    let chain = '';
    
    for (const overlay of overlays) {
      if (overlay.type === 'text') {
        chain += `textoverlay text="${overlay.properties.text}" `;
        chain += `xpos=${overlay.x} ypos=${overlay.y} `;
        if (overlay.width) chain += `font-desc="${overlay.width}px" `;
        chain += `! `;
      } else if (overlay.type === 'image') {
        chain += `multifilesrc location="${overlay.properties.imagePath}" ! `;
        chain += `decodebin ! videoscale ! `;
        chain += `video/x-raw,width=${overlay.width || 100},height=${overlay.height || 100} ! `;
        chain += `compositor name=comp ! `;
      }
    }
    
    return chain;
  }

  /**
   * 파이프라인 정지
   */
  async stopPipeline(id: string): Promise<void> {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) {
      throw new Error(`Pipeline ${id} not found`);
    }

    if (pipeline.state === PipelineState.STOPPED) {
      return;
    }

    try {
      pipeline.state = PipelineState.STOPPED;
      
      if (pipeline.process) {
        pipeline.process.kill('SIGTERM');
        
        // 강제 종료를 위한 타임아웃
        setTimeout(() => {
          if (pipeline.process && pipeline.state !== PipelineState.STOPPED) {
            pipeline.process.kill('SIGKILL');
          }
        }, 5000);
      }
      
      this.logger.log(`Pipeline ${id} stopped`);
    } catch (error) {
      this.logger.error(`Failed to stop pipeline ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * 모든 파이프라인 정지
   */
  async stopAllPipelines(): Promise<void> {
    const stopPromises = Array.from(this.pipelines.keys()).map(id => this.stopPipeline(id));
    await Promise.all(stopPromises);
  }

  /**
   * 파이프라인 재시작
   */
  async restartPipeline(id: string): Promise<void> {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) {
      throw new Error(`Pipeline ${id} not found`);
    }

    if (pipeline.restartCount >= pipeline.config.maxRestarts) {
      this.logger.error(`Pipeline ${id} exceeded maximum restart attempts`);
      pipeline.state = PipelineState.ERROR;
      return;
    }

    try {
      pipeline.state = PipelineState.RESTARTING;
      pipeline.restartCount++;
      
      await this.stopPipeline(id);
      
      // 재시작 지연
      setTimeout(async () => {
        try {
          await this.startPipeline(id);
        } catch (error) {
          this.logger.error(`Failed to restart pipeline ${id}: ${error.message}`);
          pipeline.state = PipelineState.ERROR;
        }
      }, pipeline.config.restartDelay);
      
      this.logger.log(`Pipeline ${id} restarting (attempt ${pipeline.restartCount})`);
    } catch (error) {
      this.logger.error(`Failed to restart pipeline ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * 파이프라인 프로세스 종료 처리
   */
  private handlePipelineClose(id: string, code: number): void {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) return;

    if (code === 0) {
      pipeline.state = PipelineState.STOPPED;
      this.logger.log(`Pipeline ${id} stopped normally`);
    } else {
      pipeline.state = PipelineState.ERROR;
      pipeline.lastError = `Process exited with code ${code}`;
      this.logger.error(`Pipeline ${id} exited with code ${code}`);
      
      // 자동 재시작 시도
      if (pipeline.restartCount < pipeline.config.maxRestarts) {
        this.restartPipeline(id);
      }
    }
  }

  /**
   * 파이프라인 프로세스 오류 처리
   */
  private handlePipelineError(id: string, error: Error): void {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) return;

    pipeline.state = PipelineState.ERROR;
    pipeline.lastError = error.message;
    this.logger.error(`Pipeline ${id} error: ${error.message}`);
    
    // 자동 재시작 시도
    if (pipeline.restartCount < pipeline.config.maxRestarts) {
      this.restartPipeline(id);
    }
  }

  /**
   * 메트릭 수집 시작
   */
  private startMetricsCollection(): void {
    this.metricsInterval = setInterval(() => {
      this.collectPipelineMetrics();
    }, 5000); // 5초마다 수집
  }

  /**
   * 파이프라인 메트릭 수집
   */
  private collectPipelineMetrics(): void {
    for (const [id, pipeline] of this.pipelines) {
      if (pipeline.state === PipelineState.RUNNING && pipeline.process) {
        // 실제 구현에서는 GStreamer의 프로퍼티나 시스템 모니터링을 통해 메트릭 수집
        pipeline.metrics = {
          fps: Math.random() * 30 + 15, // 임시 구현
          bitrate: Math.random() * 1000000 + 4000000,
          latency: Math.random() * 100 + 50,
          droppedFrames: Math.floor(Math.random() * 10),
          cpuUsage: Math.random() * 20 + 10,
          memoryUsage: Math.random() * 100 + 200,
          networkUsage: Math.random() * 50 + 25,
          lastUpdated: new Date(),
        };
      }
    }
  }

  /**
   * 헬스 체크 시작
   */
  private startHealthCheck(): void {
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, 10000); // 10초마다 체크
  }

  /**
   * 헬스 체크 수행
   */
  private performHealthCheck(): void {
    for (const [id, pipeline] of this.pipelines) {
      const healthCheck = pipeline.healthCheck;
      
      // 파이프라인 상태 확인
      if (pipeline.state === PipelineState.ERROR) {
        healthCheck.isHealthy = false;
        healthCheck.errorCount++;
      } else if (pipeline.state === PipelineState.RUNNING) {
        healthCheck.isHealthy = true;
        healthCheck.errorCount = 0;
      }
      
      // 업타임 계산
      if (pipeline.startTime) {
        healthCheck.uptime = Date.now() - pipeline.startTime.getTime();
      }
      
      healthCheck.lastCheck = new Date();
    }
  }

  /**
   * 파이프라인 정보 조회
   */
  getPipeline(id: string): GStreamerPipeline | undefined {
    return this.pipelines.get(id);
  }

  /**
   * 모든 파이프라인 조회
   */
  getAllPipelines(): GStreamerPipeline[] {
    return Array.from(this.pipelines.values());
  }

  /**
   * 사용 가능한 preset 조회
   */
  getAvailablePresets(): PipelinePreset[] {
    return Array.from(this.pipelinePresets.values());
  }

  /**
   * 시스템 리소스 사용량 조회
   */
  getSystemResources(): any {
    return {
      totalPipelines: this.pipelines.size,
      maxPipelines: this.maxConcurrentPipelines,
      availableSlots: this.maxConcurrentPipelines - this.pipelines.size,
      cpuCores: this.cpuCores,
      nvidiaGpuAvailable: this.isNvidiaGpuAvailable,
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
      rtmpIngest: {
        state: this.rtmpIngestState,
        port: this.rtmpIngestPort,
        connectedCameras: Array.from(this.rtmpCameras.values()).filter(c => c.isConnected).length,
        totalCameras: this.rtmpCameras.size,
      },
    };
  }

  /**
   * Prometheus 메트릭 내보내기
   */
  getPrometheusMetrics(): string {
    let metrics = '';
    
    // 파이프라인 상태 메트릭
    metrics += `# HELP fos_worker_pipeline_state Pipeline state\n`;
    metrics += `# TYPE fos_worker_pipeline_state gauge\n`;
    
    for (const [id, pipeline] of this.pipelines) {
      const stateValue = pipeline.state === PipelineState.RUNNING ? 1 : 0;
      metrics += `fos_worker_pipeline_state{id="${id}",name="${pipeline.name}"} ${stateValue}\n`;
    }
    
    // 파이프라인 성능 메트릭
    for (const [id, pipeline] of this.pipelines) {
      if (pipeline.state === PipelineState.RUNNING) {
        metrics += `# HELP fos_worker_pipeline_fps Pipeline FPS\n`;
        metrics += `# TYPE fos_worker_pipeline_fps gauge\n`;
        metrics += `fos_worker_pipeline_fps{id="${id}"} ${pipeline.metrics.fps}\n`;
        
        metrics += `# HELP fos_worker_pipeline_bitrate Pipeline bitrate\n`;
        metrics += `# TYPE fos_worker_pipeline_bitrate gauge\n`;
        metrics += `fos_worker_pipeline_bitrate{id="${id}"} ${pipeline.metrics.bitrate}\n`;
        
        metrics += `# HELP fos_worker_pipeline_latency Pipeline latency\n`;
        metrics += `# TYPE fos_worker_pipeline_latency gauge\n`;
        metrics += `fos_worker_pipeline_latency{id="${id}"} ${pipeline.metrics.latency}\n`;
      }
    }
    
    return metrics;
  }
}
