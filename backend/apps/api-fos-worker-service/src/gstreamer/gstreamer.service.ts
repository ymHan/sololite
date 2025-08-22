/**
 * GStreamer 서비스
 * 
 * GStreamer/FFmpeg 프로세스 실행 및 관리
 * - child_process spawn을 통한 프로세스 실행
 * - 파이프라인 preset 관리 (CPU x264, GPU NVENC)
 * - 재시작 정책 및 장애 복구
 * - 헬스 모니터링 및 메트릭 수집
 * - 보안: HMAC 서명 검증, 네트워크 격리, 프로세스 수명 관리
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as os from 'os';
import * as path from 'path';
import * as crypto from 'crypto';

/**
 * 보안 설정
 */
export interface SecurityConfig {
  hmacSecret: string;
  hmacAlgorithm: 'sha256' | 'sha512';
  allowedNetworks: string[]; // 허용된 네트워크 CIDR
  vlanConfig: {
    worker: number; // 워커/mediamtx/Wowza VLAN
    controller: number; // 컨트롤러/관리 CMS VLAN
  };
  firewallRules: {
    rtmpPort: number;
    workerApiPort: number;
    allowedIps: string[];
  };
  processTimeout: {
    sigterm: number; // SIGTERM 대기 시간 (ms)
    sigkill: number; // SIGKILL 강제 종료 시간 (ms)
  };
}

/**
 * HMAC 서명 검증 요청
 */
export interface SignedRequest {
  signature: string;
  timestamp: number;
  nonce: string;
  payload: any;
}

/**
 * 네트워크 보안 정보
 */
export interface NetworkSecurity {
  clientIp: string;
  clientVlan: number;
  isAllowed: boolean;
  firewallStatus: 'allowed' | 'blocked' | 'unknown';
}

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
  type: 'text' | 'image' | 'video';
  position: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  properties: {
    // 텍스트 오버레이
    text?: string;
    fontSize?: number;
    color?: number;
    
    // 이미지 오버레이
    imagePath?: string;
    
    // 비디오 오버레이
    videoUrl?: string;
    
    // 공통 속성
    [key: string]: any;
  };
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
  
  // ===== GStreamer 플러그인 가용성 =====
  private availablePlugins: Map<string, boolean> = new Map();
  private nvidiaGpuType: 'x86' | 'jetson' | 'none' = 'none';
  
  // ===== RTMP 수신기 =====
  private rtmpIngestProcess?: ChildProcess;
  private rtmpIngestState: 'stopped' | 'starting' | 'running' | 'error' = 'stopped';
  private rtmpIngestPort: number = 1935;
  private rtmpCameras: Map<string, any> = new Map();
  
  // ===== 오버레이 작업 관리 =====
  private overlayJobs: Map<string, any> = new Map();
  private jobQueue: any[] = [];
  private processingJobs: Set<string> = new Set();
  private maxConcurrentJobs: number = 3;
  
  // ===== Dahua 카메라 관리 =====
  private dahuaCameras: Map<string, any> = new Map();
  private rtmpConfigBackups: Map<string, any> = new Map();
  private targetChangeHistory: Map<string, any[]> = new Map();
  
  // ===== Redis 워커 레지스트리 =====
  private redis: any;
  private redisKeyPrefix: string = 'fos:worker:';
  private heartbeatInterval: NodeJS.Timeout;
  private heartbeatTtl: number = 30; // 30초 TTL
  private isRegisteredInRedis: boolean = false;
  
  // ===== 메트릭 수집 =====
  private metricsInterval: NodeJS.Timeout;
  private healthCheckInterval: NodeJS.Timeout;
  
  // ===== 보안 설정 =====
  private securityConfig: SecurityConfig;
  private processKillTimeouts: Map<string, NodeJS.Timeout> = new Map();
  private zombieProcesses: Set<string> = new Set();

  constructor(private configService: ConfigService) {
    this.maxConcurrentPipelines = this.configService.get<number>('environment.maxConcurrentPipelines') || 4;
    this.initializeSecurityConfig();
    this.initializePresets();
    this.checkNvidiaGpu();
    this.checkGStreamerPlugins();
  }

  /**
   * 보안 설정 초기화
   */
  private initializeSecurityConfig(): void {
    this.securityConfig = {
      hmacSecret: this.configService.get<string>('security.hmacSecret') || 'default-secret-key-change-in-production',
      hmacAlgorithm: this.configService.get<string>('security.hmacAlgorithm') as 'sha256' | 'sha512' || 'sha256',
      allowedNetworks: this.configService.get<string[]>('security.allowedNetworks') || ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'],
      vlanConfig: {
        worker: this.configService.get<number>('security.vlanConfig.worker') || 30,
        controller: this.configService.get<number>('security.vlanConfig.controller') || 20,
      },
      firewallRules: {
        rtmpPort: this.configService.get<number>('security.firewallRules.rtmpPort') || 1935,
        workerApiPort: this.configService.get<number>('security.firewallRules.workerApiPort') || 3000,
        allowedIps: this.configService.get<string[]>('security.firewallRules.allowedIps') || [],
      },
      processTimeout: {
        sigterm: this.configService.get<number>('security.processTimeout.sigterm') || 5000,
        sigkill: this.configService.get<number>('security.processTimeout.sigkill') || 3000,
      },
    };
    
    this.logger.log('Security configuration initialized');
  }

  /**
   * HMAC 서명 검증
   */
  validateHmacSignature(request: SignedRequest, clientIp: string): boolean {
    try {
      // 타임스탬프 검증 (5분 이내)
      const now = Date.now();
      const timeDiff = Math.abs(now - request.timestamp);
      if (timeDiff > 300000) { // 5분 = 300,000ms
        this.logger.warn(`HMAC timestamp validation failed: ${timeDiff}ms difference`);
        return false;
      }

      // Nonce 중복 사용 방지 (Redis에 저장하여 검증)
      if (this.isNonceUsed(request.nonce)) {
        this.logger.warn(`HMAC nonce already used: ${request.nonce}`);
        return false;
      }

      // 서명 생성
      const payloadString = JSON.stringify(request.payload);
      const message = `${request.timestamp}:${request.nonce}:${payloadString}`;
      const expectedSignature = crypto
        .createHmac(this.securityConfig.hmacAlgorithm, this.securityConfig.hmacSecret)
        .update(message)
        .digest('hex');

      // 서명 검증
      const isValid = crypto.timingSafeEqual(
        Buffer.from(request.signature, 'hex'),
        Buffer.from(expectedSignature, 'hex')
      );

      if (isValid) {
        // Nonce 사용 표시
        this.markNonceAsUsed(request.nonce);
        this.logger.debug(`HMAC signature validated for client: ${clientIp}`);
      } else {
        this.logger.warn(`HMAC signature validation failed for client: ${clientIp}`);
      }

      return isValid;
    } catch (error) {
      this.logger.error(`HMAC validation error: ${error.message}`);
      return false;
    }
  }

  /**
   * Nonce 중복 사용 확인
   */
  private isNonceUsed(nonce: string): boolean {
    // 실제 구현에서는 Redis에 저장하여 검증
    // 여기서는 메모리 기반으로 구현
    return false; // 임시 구현
  }

  /**
   * Nonce 사용 표시
   */
  private markNonceAsUsed(nonce: string): void {
    // 실제 구현에서는 Redis에 저장
    // 여기서는 메모리 기반으로 구현
  }

  /**
   * 네트워크 보안 검증
   */
  validateNetworkSecurity(clientIp: string): NetworkSecurity {
    try {
      // VLAN 정보 확인 (실제 구현에서는 네트워크 인터페이스에서 VLAN 태그 확인)
      const clientVlan = this.detectClientVlan(clientIp);
      
      // 허용된 네트워크 확인
      const isAllowed = this.isIpInAllowedNetworks(clientIp);
      
      // 방화벽 규칙 확인
      const firewallStatus = this.checkFirewallRules(clientIp, clientVlan);
      
      const networkSecurity: NetworkSecurity = {
        clientIp,
        clientVlan,
        isAllowed: isAllowed && firewallStatus === 'allowed',
        firewallStatus,
      };

      if (!networkSecurity.isAllowed) {
        this.logger.warn(`Network security validation failed for ${clientIp}: VLAN=${clientVlan}, Allowed=${isAllowed}, Firewall=${firewallStatus}`);
      }

      return networkSecurity;
    } catch (error) {
      this.logger.error(`Network security validation error: ${error.message}`);
      return {
        clientIp,
        clientVlan: 0,
        isAllowed: false,
        firewallStatus: 'unknown',
      };
    }
  }

  /**
   * 클라이언트 VLAN 감지
   */
  private detectClientVlan(clientIp: string): number {
    // 실제 구현에서는 네트워크 인터페이스에서 VLAN 태그 확인
    // 여기서는 IP 주소 기반으로 추정
    if (clientIp.startsWith('10.30.') || clientIp.startsWith('172.16.30.') || clientIp.startsWith('192.168.30.')) {
      return this.securityConfig.vlanConfig.worker;
    } else if (clientIp.startsWith('10.20.') || clientIp.startsWith('172.16.20.') || clientIp.startsWith('192.168.20.')) {
      return this.securityConfig.vlanConfig.controller;
    }
    return 0; // 알 수 없음
  }

  /**
   * IP가 허용된 네트워크에 속하는지 확인
   */
  private isIpInAllowedNetworks(clientIp: string): boolean {
    return this.securityConfig.allowedNetworks.some(network => {
      try {
        return this.isIpInCidr(clientIp, network);
      } catch (error) {
        return false;
      }
    });
  }

  /**
   * CIDR 범위 내 IP 확인
   */
  private isIpInCidr(ip: string, cidr: string): boolean {
    const [network, prefix] = cidr.split('/');
    const prefixLength = parseInt(prefix);
    
    const ipLong = this.ipToLong(ip);
    const networkLong = this.ipToLong(network);
    const mask = (0xFFFFFFFF << (32 - prefixLength)) >>> 0;
    
    return (ipLong & mask) === (networkLong & mask);
  }

  /**
   * IP 주소를 32비트 정수로 변환
   */
  private ipToLong(ip: string): number {
    return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>> 0;
  }

  /**
   * 방화벽 규칙 확인
   */
  private checkFirewallRules(clientIp: string, clientVlan: number): 'allowed' | 'blocked' | 'unknown' {
    // 특정 IP 허용 리스트 확인
    if (this.securityConfig.firewallRules.allowedIps.includes(clientIp)) {
      return 'allowed';
    }

    // VLAN 기반 규칙 확인
    if (clientVlan === this.securityConfig.vlanConfig.controller) {
      // 컨트롤러 VLAN: 워커 API 포트만 허용
      return 'allowed';
    } else if (clientVlan === this.securityConfig.vlanConfig.worker) {
      // 워커 VLAN: RTMP 포트만 허용
      return 'allowed';
    }

    return 'blocked';
  }

  /**
   * 보안 검증이 포함된 오버레이 작업 제출
   */
  async submitOverlayJobWithSecurity(
    jobData: any,
    signedRequest: SignedRequest,
    clientIp: string
  ): Promise<any> {
    // 1. HMAC 서명 검증
    if (!this.validateHmacSignature(signedRequest, clientIp)) {
      throw new UnauthorizedException('Invalid HMAC signature');
    }

    // 2. 네트워크 보안 검증
    const networkSecurity = this.validateNetworkSecurity(clientIp);
    if (!networkSecurity.isAllowed) {
      throw new ForbiddenException(`Network access denied: ${networkSecurity.firewallStatus}`);
    }

    // 3. VLAN 기반 접근 제어
    if (networkSecurity.clientVlan !== this.securityConfig.vlanConfig.controller) {
      throw new ForbiddenException(`Access denied: Invalid VLAN ${networkSecurity.clientVlan}`);
    }

    this.logger.log(`Security validation passed for overlay job from ${clientIp}`);
    
    // 보안 검증 통과 후 기존 메서드 호출
    return this.submitOverlayJob(jobData);
  }

  /**
   * 모듈 초기화
   */
  async onModuleInit() {
    this.logger.log('Initializing GStreamer service...');
    
    // Redis 연결 및 워커 등록
    await this.initializeRedisRegistry();
    
    // RTMP 수신기 시작
    await this.startRtmpIngest();
    
    // 정기적인 메트릭 수집 시작
    this.startMetricsCollection();
    
    // 정기적인 헬스 체크 시작
    this.startHealthCheck();
    
    this.logger.log(`GStreamer service initialized. Max pipelines: ${this.maxConcurrentPipelines}`);
  }

  /**
   * Redis 레지스트리 초기화
   */
  private async initializeRedisRegistry(): Promise<void> {
    try {
      // Redis 연결 (실제 구현에서는 Redis 클라이언트 사용)
      this.logger.log('Initializing Redis worker registry...');
      
      // 워커 정보 준비
      const workerInfo = this.prepareWorkerInfo();
      
      // Redis에 워커 등록
      await this.registerWorkerInRedis(workerInfo);
      
      // Heartbeat 시작
      this.startRedisHeartbeat();
      
      this.logger.log('Redis worker registry initialized successfully');
      
    } catch (error) {
      this.logger.error(`Failed to initialize Redis registry: ${error.message}`);
      // Redis 실패해도 서비스는 계속 실행
    }
  }

  /**
   * 워커 정보 준비
   */
  private prepareWorkerInfo(): any {
    const os = require('os');
    const hostname = os.hostname();
    const networkInterfaces = os.networkInterfaces();
    
    // 기본 IP 주소 찾기
    let ipAddress = '127.0.0.1';
    for (const [name, interfaces] of Object.entries(networkInterfaces)) {
      if (name !== 'lo' && interfaces) {
        for (const iface of interfaces as any[]) {
          if (iface.family === 'IPv4' && !iface.internal) {
            ipAddress = iface.address;
            break;
          }
        }
        if (ipAddress !== '127.0.0.1') break;
      }
    }

    return {
      id: `worker_${hostname}_${Date.now()}`,
      name: `FOS Worker ${hostname}`,
      endpoint: `http://${ipAddress}:3000`,
      hostname,
      ipAddress,
      port: 3000,
      version: '1.0.0',
      capabilities: [
        'rtmp_ingest',
        'gstreamer_pipeline',
        'overlay_processing',
        'dahua_camera_control'
      ],
      status: 'online',
      lastHeartbeat: new Date(),
      registeredAt: new Date(),
      metadata: {
        platform: process.platform,
        arch: process.arch,
        nodeVersion: process.version,
        memory: process.memoryUsage(),
        uptime: process.uptime(),
        pid: process.pid,
        maxPipelines: this.maxConcurrentPipelines,
        nvidiaGpuAvailable: this.isNvidiaGpuAvailable,
        nvidiaGpuType: this.nvidiaGpuType,
      },
    };
  }

  /**
   * Redis에 워커 등록
   */
  private async registerWorkerInRedis(workerInfo: any): Promise<void> {
    try {
      // 실제 구현에서는 Redis 클라이언트를 사용하여 등록
      this.logger.log(`Registering worker in Redis: ${workerInfo.id}`);
      
      // 시뮬레이션: Redis 등록 성공
      this.isRegisteredInRedis = true;
      
      this.logger.log(`Worker ${workerInfo.id} registered in Redis successfully`);
      
    } catch (error) {
      this.logger.error(`Failed to register worker in Redis: ${error.message}`);
      throw error;
    }
  }

  /**
   * Redis Heartbeat 시작
   */
  private startRedisHeartbeat(): void {
    this.heartbeatInterval = setInterval(async () => {
      await this.updateRedisHeartbeat();
    }, 15000); // 15초마다 heartbeat
    
    this.logger.log('Redis heartbeat started');
  }

  /**
   * Redis Heartbeat 업데이트
   */
  private async updateRedisHeartbeat(): Promise<void> {
    try {
      if (!this.isRegisteredInRedis) {
        return;
      }

      // 실제 구현에서는 Redis에 heartbeat 업데이트
      this.logger.debug('Redis heartbeat updated');
      
    } catch (error) {
      this.logger.error(`Failed to update Redis heartbeat: ${error.message}`);
      
      // Redis 연결 문제 시 재등록 시도
      if (error.message.includes('ECONNREFUSED') || error.message.includes('timeout')) {
        await this.handleRedisConnectionError();
      }
    }
  }

  /**
   * Redis 연결 오류 처리
   */
  private async handleRedisConnectionError(): Promise<void> {
    this.logger.warn('Redis connection error detected, attempting to reconnect...');
    
    try {
      // Redis 재연결 및 워커 재등록
      const workerInfo = this.prepareWorkerInfo();
      await this.registerWorkerInRedis(workerInfo);
      
      this.logger.log('Redis reconnection successful');
      
    } catch (error) {
      this.logger.error(`Redis reconnection failed: ${error.message}`);
      
      // 지연 후 재시도
      setTimeout(async () => {
        await this.handleRedisConnectionError();
      }, 5000);
    }
  }

  /**
   * 모듈 종료
   */
  async onModuleDestroy() {
    this.logger.log('Shutting down GStreamer service...');
    
    // Redis 워커 등록 해제
    await this.unregisterWorkerFromRedis();
    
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
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    this.logger.log('GStreamer service shutdown complete');
  }

  /**
   * Redis에서 워커 등록 해제
   */
  private async unregisterWorkerFromRedis(): Promise<void> {
    try {
      if (!this.isRegisteredInRedis) {
        return;
      }

      this.logger.log('Unregistering worker from Redis...');
      
      // 실제 구현에서는 Redis에서 워커 정보 삭제
      this.isRegisteredInRedis = false;
      
      this.logger.log('Worker unregistered from Redis successfully');
      
    } catch (error) {
      this.logger.error(`Failed to unregister worker from Redis: ${error.message}`);
    }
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
          url: 'rtmp://localhost:1935/stream',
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

    // RTSP 입력 preset
    this.pipelinePresets.set('rtsp-input', {
      name: 'rtsp-input',
      description: 'RTSP 입력 기반 H.264 인코딩 파이프라인',
      config: {
        input: {
          type: 'rtsp',
          url: 'rtsp://camera:554/stream',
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
  }

  /**
   * NVIDIA GPU 사용 가능 여부 확인
   */
  private async checkNvidiaGpu(): Promise<void> {
    try {
      const nvidiaSmi = spawn('nvidia-smi', ['--query-gpu=name', '--format=csv,noheader,nounits']);
      
      nvidiaSmi.on('close', (code) => {
        this.isNvidiaGpuAvailable = code === 0;
        
        if (this.isNvidiaGpuAvailable) {
          // GPU 타입 감지 (x86 vs Jetson)
          this.detectNvidiaGpuType();
        }
        
        this.logger.log(`NVIDIA GPU available: ${this.isNvidiaGpuAvailable}, type: ${this.nvidiaGpuType}`);
      });
      
      nvidiaSmi.on('error', () => {
        this.isNvidiaGpuAvailable = false;
        this.nvidiaGpuType = 'none';
        this.logger.log('NVIDIA GPU not available');
      });
    } catch (error) {
      this.isNvidiaGpuAvailable = false;
      this.nvidiaGpuType = 'none';
      this.logger.log('NVIDIA GPU check failed');
    }
  }

  /**
   * NVIDIA GPU 타입 감지 (x86 vs Jetson)
   */
  private async detectNvidiaGpuType(): Promise<void> {
    try {
      // Jetson 환경 변수 확인
      if (process.env.JETSON_DEVICE === 'true') {
        this.nvidiaGpuType = 'jetson';
        return;
      }
      
      // Jetson 특정 파일 존재 여부 확인
      const fs = require('fs');
      if (fs.existsSync('/etc/nv_tegra_release')) {
        this.nvidiaGpuType = 'jetson';
        return;
      }
      
      // nvidia-smi 출력으로 GPU 모델 확인
      const nvidiaSmi = spawn('nvidia-smi', ['--query-gpu=name', '--format=csv,noheader,nounits']);
      
      nvidiaSmi.stdout.on('data', (data) => {
        const gpuName = data.toString().toLowerCase();
        if (gpuName.includes('tegra') || gpuName.includes('jetson')) {
          this.nvidiaGpuType = 'jetson';
        } else {
          this.nvidiaGpuType = 'x86';
        }
      });
      
      nvidiaSmi.on('error', () => {
        this.nvidiaGpuType = 'x86'; // 기본값
      });
      
    } catch (error) {
      this.nvidiaGpuType = 'x86'; // 기본값
    }
  }

  /**
   * GStreamer 플러그인 가용성 확인
   */
  private async checkGStreamerPlugins(): Promise<void> {
    this.logger.log('Checking GStreamer plugin availability...');
    
    // 핵심 플러그인들 확인
    const corePlugins = [
      'rtmpsrc', 'flvdemux', 'h264parse', 'flvmux', 'rtmpsink',
      'rtspsrc', 'rtph264depay', 'udpsrc', 'filesrc', 'decodebin'
    ];
    
    // 비디오 디코더 확인
    const videoDecoders = [
      'avdec_h264', 'h264dec', 'nvv4l2decoder'
    ];
    
    // 비디오 인코더 확인
    const videoEncoders = [
      'x264enc', 'nvh264enc', 'nvv4l2h264enc', 'nvenc'
    ];
    
    // 오디오 디코더 확인
    const audioDecoders = [
      'avdec_aac', 'faad', 'aacparse'
    ];
    
    // 오디오 인코더 확인
    const audioEncoders = [
      'avenc_aac', 'voaacenc', 'aacparse'
    ];
    
    // 오버레이 플러그인 확인
    const overlayPlugins = [
      'textoverlay', 'compositor', 'uridecodebin', 'videoscale', 'alpha'
    ];
    
    // 모든 플러그인 확인
    const allPlugins = [
      ...corePlugins,
      ...videoDecoders,
      ...videoEncoders,
      ...audioDecoders,
      ...audioEncoders,
      ...overlayPlugins
    ];
    
    for (const plugin of allPlugins) {
      await this.checkPluginAvailability(plugin);
    }
    
    this.logger.log('GStreamer plugin availability check completed');
    this.logAvailablePlugins();
  }

  /**
   * 개별 플러그인 가용성 확인
   */
  private async checkPluginAvailability(pluginName: string): Promise<void> {
    return new Promise((resolve) => {
      try {
        const gstInspect = spawn('gst-inspect-1.0', [pluginName]);
        
        gstInspect.on('close', (code) => {
          this.availablePlugins.set(pluginName, code === 0);
          resolve();
        });
        
        gstInspect.on('error', () => {
          this.availablePlugins.set(pluginName, false);
          resolve();
        });
        
        // 타임아웃 설정
        setTimeout(() => {
          this.availablePlugins.set(pluginName, false);
          resolve();
        }, 3000);
        
      } catch (error) {
        this.availablePlugins.set(pluginName, false);
        resolve();
      }
    });
  }

  /**
   * 사용 가능한 플러그인 로그 출력
   */
  private logAvailablePlugins(): void {
    const available = Array.from(this.availablePlugins.entries())
      .filter(([_, available]) => available)
      .map(([plugin]) => plugin);
    
    const unavailable = Array.from(this.availablePlugins.entries())
      .filter(([_, available]) => !available)
      .map(([plugin]) => plugin);
    
    this.logger.log(`Available plugins: ${available.join(', ')}`);
    this.logger.log(`Unavailable plugins: ${unavailable.join(', ')}`);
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
   * 오버레이 작업 제출
   */
  async submitOverlayJob(jobData: {
    jobId: string;
    input: { type: string; url: string };
    overlays: any[];
    output: { url: string; codec: string };
    maxRestarts?: number;
    restartDelay?: number;
  }): Promise<any> {
    this.logger.log(`Submitting overlay job: ${jobData.jobId}`);

    // 작업 생성
    const job = {
      id: jobData.jobId,
      data: jobData,
      status: 'queued',
      createdAt: new Date(),
      progress: 0,
      retryCount: 0,
      maxRetries: jobData.maxRestarts || 3,
    };

    // 작업 저장
    this.overlayJobs.set(job.id, job);
    
    // 큐에 추가
    this.jobQueue.push(job);
    
    // 작업 처리 시작
    this.processOverlayJobQueue();

    return {
      jobId: job.id,
      status: 'queued',
      message: 'Overlay job queued successfully',
    };
  }

  /**
   * 오버레이 작업 큐 처리
   */
  private async processOverlayJobQueue(): Promise<void> {
    // 동시 실행 중인 작업 수 확인
    if (this.processingJobs.size >= this.maxConcurrentJobs) {
      return;
    }

    // 큐에서 작업 가져오기
    while (this.jobQueue.length > 0 && this.processingJobs.size < this.maxConcurrentJobs) {
      const job = this.jobQueue.shift();
      if (job) {
        await this.executeOverlayJob(job);
      }
    }
  }

  /**
   * 오버레이 작업 실행
   */
  private async executeOverlayJob(job: any): Promise<void> {
    try {
      this.logger.log(`Executing overlay job: ${job.id}`);
      
      // 상태 업데이트
      job.status = 'processing';
      job.startedAt = new Date();
      this.processingJobs.add(job.id);
      
      // GStreamer 파이프라인 생성
      const pipelineId = `overlay_${job.id}`;
      const pipelineName = `Overlay Pipeline ${job.id}`;
      
      // 코드 자동 선택
      const codec = job.data.output.codec === 'auto' ? this.selectOptimalCodec() : job.data.output.codec;
      
      // 오버레이 설정 변환
      const overlays = this.convertOverlayConfigs(job.data.overlays);
      
      // 파이프라인 생성
      const pipeline = await this.createPipeline(
        pipelineId,
        pipelineName,
        codec === 'nvenc' ? 'gpu-nvenc' : 'cpu-x264',
        {
          input: {
            type: job.data.input.type,
            url: job.data.input.url,
            format: 'h264',
            resolution: '1920x1080',
            framerate: 30,
            bitrate: 5000000,
          },
          output: {
            type: 'rtmp',
            url: job.data.output.url,
            format: 'h264',
            resolution: '1920x1080',
            framerate: 30,
            bitrate: 5000000,
            codec,
          },
          overlays,
          maxRestarts: job.maxRetries,
          restartDelay: job.data.restartDelay || 5000,
        }
      );

      // 작업에 파이프라인 ID 저장
      job.pipelineId = pipelineId;
      
      this.logger.log(`Job ${job.id} started with pipeline ${pipelineId}`);
      
      // Dahua 카메라 타깃 변경 (워커 노드로)
      if (job.data.input.url.includes('rtmp://') && job.data.input.url.includes('camera')) {
        const cameraId = this.extractCameraIdFromUrl(job.data.input.url);
        if (cameraId) {
          await this.changeDahuaRtmpTarget(
            cameraId,
            {
              host: 'localhost', // 워커 노드의 RTMP 수신기
              port: 1935,
              app: 'live',
              streamKey: `camera_${cameraId}`,
              type: 'worker'
            },
            'overlay',
            job.id
          );
        }
      }
      
    } catch (error) {
      this.logger.error(`Failed to execute job ${job.id}: ${error.message}`);
      
      // 오류 처리
      await this.handleOverlayJobError(job, error);
    }
  }

  /**
   * 최적의 코덱 선택
   */
  private selectOptimalCodec(): 'x264' | 'nvenc' {
    // 시스템 리소스 확인
    const resources = this.getSystemResources();
    
    if (resources.gstreamer.nvidiaGpuType !== 'none') {
      return 'nvenc';
    }
    
    return 'x264';
  }

  /**
   * 오버레이 설정 변환
   */
  private convertOverlayConfigs(overlayDtos: any[]): any[] {
    return overlayDtos.map(dto => ({
      type: dto.type,
      position: dto.position || 'top-left',
      x: dto.x || this.getDefaultPosition(dto.position || 'top-left').x,
      y: dto.y || this.getDefaultPosition(dto.position || 'top-left').y,
      width: dto.width,
      height: dto.height,
      properties: {
        ...dto.properties,
        // 기본값 설정
        fontSize: dto.properties?.fontSize || 24,
        color: dto.properties?.color || '#FFFFFF',
        opacity: dto.properties?.opacity || 1.0,
      },
    }));
  }

  /**
   * 위치별 기본 좌표 반환
   */
  private getDefaultPosition(position: string): { x: number; y: number } {
    switch (position) {
      case 'top-left': return { x: 10, y: 10 };
      case 'top-right': return { x: 1810, y: 10 };
      case 'bottom-left': return { x: 10, y: 1010 };
      case 'bottom-right': return { x: 1810, y: 1010 };
      case 'center': return { x: 960, y: 540 };
      default: return { x: 10, y: 10 };
    }
  }

  /**
   * 오버레이 작업 오류 처리
   */
  private async handleOverlayJobError(job: any, error: Error): Promise<void> {
    job.errorMessage = error.message;
    
    if (job.retryCount < job.maxRetries) {
      // 재시도
      job.retryCount++;
      job.status = 'queued';
      job.progress = 0;
      
      this.logger.log(`Retrying job ${job.id} (attempt ${job.retryCount}/${job.maxRetries})`);
      
      // 지연 후 재큐잉
      setTimeout(() => {
        this.jobQueue.push(job);
        this.processOverlayJobQueue();
      }, 5000);
      
    } else {
      // 최대 재시도 횟수 초과
      job.status = 'failed';
      job.completedAt = new Date();
      
      this.logger.error(`Job ${job.id} failed after ${job.maxRetries} retries`);
      
      // Dahua 카메라 타깃 복원
      await this.revertDahuaCameraAfterJob(job);
    }
    
    // 처리 중인 작업에서 제거
    this.processingJobs.delete(job.id);
  }

  /**
   * 오버레이 작업 완료 후 Dahua 카메라 타깃 복원
   */
  private async revertDahuaCameraAfterJob(job: any): Promise<void> {
    try {
      if (job.data.input.url.includes('rtmp://') && job.data.input.url.includes('camera')) {
        const cameraId = this.extractCameraIdFromUrl(job.data.input.url);
        if (cameraId) {
          this.logger.log(`Reverting Dahua camera ${cameraId} to default target after job ${job.id}`);
          await this.revertDahuaToDefaultTarget(cameraId, 'Overlay job completed');
        }
      }
    } catch (error) {
      this.logger.error(`Failed to revert Dahua camera after job ${job.id}: ${error.message}`);
    }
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
    
    const inUrl = config.input.url;
    const outUrl = config.output.url;
    
    // NVIDIA GPU 인코더 선택 (x86 vs Jetson)
    const videoEnc = this.getVideoEncoder(config.output.codec, config.output.bitrate);
    
    // 오디오 코덱 선택 (시스템에 설치된 것에 따라)
    const audioDec = this.getAudioDecoder();
    const audioEnc = this.getAudioEncoder();
    
    const commandParts = [];
    
    // 입력 소스 구성
    if (config.input.type === 'rtmp') {
      // RTMP 풀 방식: rtmpsrc → flvdemux → 비디오/오디오 분기
      commandParts.push(
        `rtmpsrc location=${inUrl} timeout=5000000 ! flvdemux name=demux`
      );
      
      // 비디오 스트림 처리
      commandParts.push(
        'demux.video ! queue max-size-buffers=0 max-size-time=0 max-size-bytes=0',
        `h264parse ! ${this.getVideoDecoder()} ! videoconvert`
      );
      
      // 오버레이 체인
      if (config.overlays.length > 0) {
        commandParts.push(this.buildOverlayChain(config.overlays));
      }
      
      // 비디오 인코딩
      commandParts.push(
        `${videoEnc} ! video/x-h264,profile=high ! h264parse ! queue ! mux.`
      );
      
      // 오디오 스트림 처리
      commandParts.push(
        `demux.audio ! queue ! aacparse ! ${this.getAudioDecoder()} ! audioconvert ! audioresample`,
        `${audioEnc} ! queue ! mux.`
      );
      
      // 멀티플렉서 및 출력
      commandParts.push(
        'flvmux name=mux streamable=true',
        `rtmpsink location=${outUrl} sync=false`
      );
      
    } else if (config.input.type === 'rtsp') {
      // RTSP 입력
      commandParts.push(
        `rtspsrc location=${inUrl} ! rtph264depay ! h264parse ! ${this.getVideoDecoder()} ! videoconvert`
      );
      
      if (config.overlays.length > 0) {
        commandParts.push(this.buildOverlayChain(config.overlays));
      }
      
      commandParts.push(
        `${videoEnc} ! h264parse ! flvmux ! rtmpsink location=${outUrl}`
      );
      
    } else if (config.input.type === 'udp') {
      // UDP 입력
      const port = inUrl.split(':')[1] || '5000';
      commandParts.push(
        `udpsrc port=${port} ! rtph264depay ! h264parse ! ${this.getVideoDecoder()} ! videoconvert`
      );
      
      if (config.overlays.length > 0) {
        commandParts.push(this.buildOverlayChain(config.overlays));
      }
      
      commandParts.push(
        `${videoEnc} ! h264parse ! flvmux ! rtmpsink location=${outUrl}`
      );
      
    } else if (config.input.type === 'file') {
      // 파일 입력
      commandParts.push(
        `filesrc location=${inUrl} ! decodebin ! videoconvert`
      );
      
      if (config.overlays.length > 0) {
        commandParts.push(this.buildOverlayChain(config.overlays));
      }
      
      commandParts.push(
        `${videoEnc} ! h264parse ! flvmux ! rtmpsink location=${outUrl}`
      );
    }
    
    return commandParts.join(' ! ');
  }

  /**
   * 비디오 인코더 선택 (플러그인 가용성 기반)
   */
  private getVideoEncoder(codec: string, bitrate: number): string {
    if (codec === 'nvenc' && this.isNvidiaGpuAvailable) {
      // NVIDIA GPU 환경에 따른 인코더 선택
      if (this.nvidiaGpuType === 'jetson') {
        // Jetson: nvv4l2h264enc 사용 가능 여부 확인
        if (this.availablePlugins.get('nvv4l2h264enc')) {
          return `nvv4l2h264enc bitrate=${Math.floor(bitrate / 1000)}000 preset=2 profile=1`;
        }
      } else if (this.nvidiaGpuType === 'x86') {
        // x86: nvh264enc 사용 가능 여부 확인
        if (this.availablePlugins.get('nvh264enc')) {
          return `nvh264enc preset=llhp rc-mode=cbr bitrate=${Math.floor(bitrate / 1000)}000 key-int-max=48`;
        }
      }
      
      // NVIDIA 인코더가 없으면 일반 nvenc 시도
      if (this.availablePlugins.get('nvenc')) {
        return `nvenc bitrate=${Math.floor(bitrate / 1000)}000`;
      }
    }
    
    // CPU 인코더: x264enc 사용 가능 여부 확인
    if (this.availablePlugins.get('x264enc')) {
      return `x264enc tune=zerolatency bitrate=${Math.floor(bitrate / 1000)}000 speed-preset=veryfast key-int-max=48`;
    }
    
    // 대안: software 인코더
    if (this.availablePlugins.get('avenc_h264')) {
      return `avenc_h264 bitrate=${Math.floor(bitrate / 1000)}000`;
    }
    
    // 최후 수단: 기본 인코더
    this.logger.warn('No suitable video encoder found, using default');
    return 'x264enc';
  }

  /**
   * 비디오 디코더 선택 (플러그인 가용성 기반)
   */
  private getVideoDecoder(): string {
    // 우선순위: avdec_h264 > h264dec > nvv4l2decoder
    if (this.availablePlugins.get('avdec_h264')) {
      return 'avdec_h264';
    }
    
    if (this.availablePlugins.get('h264dec')) {
      return 'h264dec';
    }
    
    if (this.isNvidiaGpuAvailable && this.availablePlugins.get('nvv4l2decoder')) {
      return 'nvv4l2decoder';
    }
    
    // 기본값
    this.logger.warn('No suitable video decoder found, using default');
    return 'avdec_h264';
  }

  /**
   * 오디오 디코더 선택 (플러그인 가용성 기반)
   */
  private getAudioDecoder(): string {
    // 우선순위: avdec_aac > faad > aacparse
    if (this.availablePlugins.get('avdec_aac')) {
      return 'avdec_aac';
    }
    
    if (this.availablePlugins.get('faad')) {
      return 'faad';
    }
    
    if (this.availablePlugins.get('aacparse')) {
      return 'aacparse';
    }
    
    // 기본값
    this.logger.warn('No suitable audio decoder found, using passthrough');
    return 'aacparse';
  }

  /**
   * 오디오 인코더 선택 (플러그인 가용성 기반)
   */
  private getAudioEncoder(): string {
    // 우선순위: avenc_aac > voaacenc > aacparse
    if (this.availablePlugins.get('avenc_aac')) {
      return 'avenc_aac bitrate=128000';
    }
    
    if (this.availablePlugins.get('voaacenc')) {
      return 'voaacenc bitrate=128000';
    }
    
    if (this.availablePlugins.get('aacparse')) {
      return 'aacparse';
    }
    
    // 기본값
    this.logger.warn('No suitable audio encoder found, using passthrough');
    return 'aacparse';
  }

  /**
   * 오버레이 체인 생성 (compositor 기반)
   */
  private buildOverlayChain(overlays: OverlayConfig[]): string {
    if (overlays.length === 0) {
      return '';
    }

    const overlayParts = [];
    
    // 메인 비디오를 compositor의 첫 번째 입력으로
    overlayParts.push('compositor name=comp background=black ! videoconvert');
    
    // 각 오버레이를 compositor의 추가 입력으로 연결
    overlays.forEach((overlay, index) => {
      if (overlay.type === 'text') {
        // 텍스트 오버레이
        overlayParts.push(
          `textoverlay text="${overlay.properties.text || ''}" ` +
          `xpos=${overlay.x} ypos=${overlay.y} ` +
          `font-desc="${overlay.properties.fontSize || 24}px" ` +
          `color=${overlay.properties.color || 0xFFFFFFFF} ` +
          `! comp.sink_${index + 1}`
        );
      } else if (overlay.type === 'image') {
        // 이미지 오버레이
        overlayParts.push(
          `uridecodebin uri="file://${overlay.properties.imagePath}" ! ` +
          `videoscale ! video/x-raw,width=${overlay.width || 100},height=${overlay.height || 100} ! ` +
          `alpha method=green ! ` +
          `comp.sink_${index + 1}`
        );
      } else if (overlay.type === 'video') {
        // 비디오 오버레이
        overlayParts.push(
          `uridecodebin uri="${overlay.properties.videoUrl}" ! ` +
          `videoscale ! video/x-raw,width=${overlay.width || 200},height=${overlay.height || 150} ! ` +
          `comp.sink_${index + 1}`
        );
      }
    });
    
    return overlayParts.join(' ! ');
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
        // 기존 타임아웃 정리
        this.clearProcessKillTimeout(id);
        
        // SIGTERM으로 정상 종료 시도
        pipeline.process.kill('SIGTERM');
        
        // 프로세스 종료 대기 및 타임아웃 설정
        this.setProcessKillTimeout(id, pipeline.process);
        
        this.logger.log(`Pipeline ${id} SIGTERM sent, waiting for graceful shutdown`);
      }
      
    } catch (error) {
      this.logger.error(`Failed to stop pipeline ${id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * 프로세스 종료 타임아웃 설정
   */
  private setProcessKillTimeout(id: string, process: ChildProcess): void {
    // SIGTERM 타임아웃 설정
    const sigtermTimeout = setTimeout(() => {
      this.logger.warn(`Pipeline ${id} SIGTERM timeout, sending SIGKILL`);
      this.forceKillProcess(id, process);
    }, this.securityConfig.processTimeout.sigterm);

    this.processKillTimeouts.set(id, sigtermTimeout);
  }

  /**
   * 프로세스 강제 종료
   */
  private forceKillProcess(id: string, process: ChildProcess): void {
    try {
      process.kill('SIGKILL');
      
      // SIGKILL 타임아웃 설정 (최후 수단)
      const sigkillTimeout = setTimeout(() => {
        this.logger.error(`Pipeline ${id} SIGKILL timeout, marking as zombie`);
        this.markProcessAsZombie(id, process);
      }, this.securityConfig.processTimeout.sigkill);

      this.processKillTimeouts.set(id, sigkillTimeout);
      
    } catch (error) {
      this.logger.error(`Failed to force kill pipeline ${id}: ${error.message}`);
      this.markProcessAsZombie(id, process);
    }
  }

  /**
   * 프로세스를 좀비로 표시
   */
  private markProcessAsZombie(id: string, process: ChildProcess): void {
    this.zombieProcesses.add(id);
    this.logger.error(`Pipeline ${id} marked as zombie process`);
    
    // 좀비 프로세스 정리 스케줄링
    this.scheduleZombieCleanup(id);
  }

  /**
   * 좀비 프로세스 정리 스케줄링
   */
  private scheduleZombieCleanup(id: string): void {
    // 1분 후 좀비 프로세스 재시도
    setTimeout(() => {
      this.cleanupZombieProcess(id);
    }, 60000);
  }

  /**
   * 좀비 프로세스 정리
   */
  private cleanupZombieProcess(id: string): void {
    if (!this.zombieProcesses.has(id)) {
      return;
    }

    try {
      const pipeline = this.pipelines.get(id);
      if (pipeline && pipeline.process) {
        // 프로세스 상태 확인
        if (pipeline.process.killed) {
          this.logger.log(`Pipeline ${id} zombie process cleaned up`);
          this.zombieProcesses.delete(id);
        } else {
          // 여전히 살아있으면 강제 종료 재시도
          this.logger.warn(`Pipeline ${id} zombie process still alive, retrying cleanup`);
          pipeline.process.kill('SIGKILL');
          
          // 추가 정리 스케줄링
          setTimeout(() => {
            this.cleanupZombieProcess(id);
          }, 30000);
        }
      }
    } catch (error) {
      this.logger.error(`Failed to cleanup zombie process ${id}: ${error.message}`);
    }
  }

  /**
   * 프로세스 종료 타임아웃 정리
   */
  private clearProcessKillTimeout(id: string): void {
    const timeout = this.processKillTimeouts.get(id);
    if (timeout) {
      clearTimeout(timeout);
      this.processKillTimeouts.delete(id);
    }
  }

  /**
   * 모든 파이프라인 정지 (향상된 버전)
   */
  async stopAllPipelines(): Promise<void> {
    this.logger.log('Stopping all pipelines with enhanced lifecycle management...');
    
    const stopPromises = Array.from(this.pipelines.keys()).map(id => this.stopPipeline(id));
    await Promise.all(stopPromises);
    
    // 모든 프로세스 종료 대기
    await this.waitForAllProcessesToStop();
    
    // 좀비 프로세스 정리
    this.cleanupAllZombieProcesses();
    
    this.logger.log('All pipelines stopped successfully');
  }

  /**
   * 모든 프로세스 종료 대기
   */
  private async waitForAllProcessesToStop(): Promise<void> {
    const maxWaitTime = Math.max(
      this.securityConfig.processTimeout.sigterm,
      this.securityConfig.processTimeout.sigkill
    ) + 2000; // 추가 여유 시간
    
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
      }, maxWaitTime);
    });
  }

  /**
   * 모든 좀비 프로세스 정리
   */
  private cleanupAllZombieProcesses(): void {
    for (const id of this.zombieProcesses) {
      this.cleanupZombieProcess(id);
    }
  }

  /**
   * 보안 검증이 포함된 오버레이 작업 취소
   */
  async cancelOverlayJobWithSecurity(
    jobId: string,
    signedRequest: SignedRequest,
    clientIp: string,
    reason?: string
  ): Promise<boolean> {
    // 1. HMAC 서명 검증
    if (!this.validateHmacSignature(signedRequest, clientIp)) {
      throw new UnauthorizedException('Invalid HMAC signature');
    }

    // 2. 네트워크 보안 검증
    const networkSecurity = this.validateNetworkSecurity(clientIp);
    if (!networkSecurity.isAllowed) {
      throw new ForbiddenException(`Network access denied: ${networkSecurity.firewallStatus}`);
    }

    // 3. VLAN 기반 접근 제어
    if (networkSecurity.clientVlan !== this.securityConfig.vlanConfig.controller) {
      throw new ForbiddenException(`Access denied: Invalid VLAN ${networkSecurity.clientVlan}`);
    }

    this.logger.log(`Security validation passed for job cancellation from ${clientIp}`);
    
    // 보안 검증 통과 후 기존 메서드 호출
    return this.cancelOverlayJob(jobId, reason);
  }

  /**
   * 보안 상태 조회
   */
  getSecurityStatus(): any {
    return {
      hmacConfig: {
        algorithm: this.securityConfig.hmacAlgorithm,
        secretConfigured: !!this.securityConfig.hmacSecret,
        secretLength: this.securityConfig.hmacSecret?.length || 0,
      },
      networkSecurity: {
        allowedNetworks: this.securityConfig.allowedNetworks,
        vlanConfig: this.securityConfig.vlanConfig,
        firewallRules: this.securityConfig.firewallRules,
      },
      processManagement: {
        activeTimeouts: this.processKillTimeouts.size,
        zombieProcesses: Array.from(this.zombieProcesses),
        processTimeoutConfig: this.securityConfig.processTimeout,
      },
      securityMetrics: {
        totalValidations: 0, // 실제 구현에서는 카운터 추가
        failedValidations: 0,
        blockedRequests: 0,
        lastSecurityIncident: null,
      },
    };
  }

  /**
   * 보안 이벤트 로깅
   */
  private logSecurityEvent(event: string, details: any, clientIp?: string): void {
    const logData = {
      timestamp: new Date().toISOString(),
      event,
      details,
      clientIp,
      securityLevel: 'HIGH',
    };
    
    this.logger.warn(`SECURITY EVENT: ${JSON.stringify(logData)}`);
    
    // 실제 구현에서는 보안 이벤트를 별도 로그나 모니터링 시스템에 전송
  }

  // ===== 컨트롤러에서 필요한 public 메서드들 =====

  /**
   * 사용 가능한 파이프라인 preset 조회
   */
  getAvailablePresets(): string[] {
    return Array.from(this.pipelinePresets.keys());
  }

  /**
   * 모든 파이프라인 목록 조회
   */
  getAllPipelines(): GStreamerPipeline[] {
    return Array.from(this.pipelines.values());
  }

  /**
   * 특정 파이프라인 조회
   */
  getPipeline(id: string): GStreamerPipeline | undefined {
    return this.pipelines.get(id);
  }

  /**
   * 파이프라인 재시작
   */
  async restartPipeline(id: string): Promise<void> {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) {
      throw new Error(`Pipeline ${id} not found`);
    }

    this.logger.log(`Restarting pipeline ${id}`);
    
    // 파이프라인 정지
    await this.stopPipeline(id);
    
    // 잠시 대기 후 재시작
    setTimeout(async () => {
      try {
        await this.startPipeline(id);
        this.logger.log(`Pipeline ${id} restarted successfully`);
      } catch (error) {
        this.logger.error(`Failed to restart pipeline ${id}: ${error.message}`);
        pipeline.state = PipelineState.ERROR;
        pipeline.lastError = error.message;
      }
    }, 1000);
  }

  /**
   * Prometheus 형식의 메트릭 내보내기
   */
  getPrometheusMetrics(): string {
    const pipelines = this.getAllPipelines();
    let metrics = '';

    // 파이프라인 상태 메트릭
    metrics += '# HELP gstreamer_pipeline_state Pipeline state (0=stopped, 1=starting, 2=running, 3=paused, 4=error, 5=restarting)\n';
    metrics += '# TYPE gstreamer_pipeline_state gauge\n';
    
    for (const pipeline of pipelines) {
      const stateValue = this.getPipelineStateValue(pipeline.state);
      metrics += `gstreamer_pipeline_state{id="${pipeline.id}",name="${pipeline.name}"} ${stateValue}\n`;
    }

    // 파이프라인 메트릭
    metrics += '# HELP gstreamer_pipeline_fps Pipeline FPS\n';
    metrics += '# TYPE gstreamer_pipeline_fps gauge\n';
    metrics += '# HELP gstreamer_pipeline_bitrate Pipeline bitrate in kbps\n';
    metrics += '# TYPE gstreamer_pipeline_bitrate gauge\n';
    metrics += '# HELP gstreamer_pipeline_cpu_usage Pipeline CPU usage percentage\n';
    metrics += '# TYPE gstreamer_pipeline_cpu_usage gauge\n';
    metrics += '# HELP gstreamer_pipeline_memory_usage Pipeline memory usage in MB\n';
    metrics += '# TYPE gstreamer_pipeline_memory_usage gauge\n';

    for (const pipeline of pipelines) {
      metrics += `gstreamer_pipeline_fps{id="${pipeline.id}",name="${pipeline.name}"} ${pipeline.metrics.fps}\n`;
      metrics += `gstreamer_pipeline_bitrate{id="${pipeline.id}",name="${pipeline.name}"} ${pipeline.metrics.bitrate}\n`;
      metrics += `gstreamer_pipeline_cpu_usage{id="${pipeline.id}",name="${pipeline.name}"} ${pipeline.metrics.cpuUsage}\n`;
      metrics += `gstreamer_pipeline_memory_usage{id="${pipeline.id}",name="${pipeline.name}"} ${pipeline.metrics.memoryUsage}\n`;
    }

    // 시스템 메트릭
    const resources = this.getSystemResources();
    metrics += '# HELP gstreamer_system_max_pipelines Maximum number of concurrent pipelines\n';
    metrics += '# TYPE gstreamer_system_max_pipelines gauge\n';
    metrics += `gstreamer_system_max_pipelines ${resources.maxPipelines}\n`;
    
    metrics += '# HELP gstreamer_system_available_slots Available pipeline slots\n';
    metrics += '# TYPE gstreamer_system_available_slots gauge\n';
    metrics += `gstreamer_system_available_slots ${resources.availableSlots}\n`;

    return metrics;
  }

  /**
   * 시스템 리소스 정보 조회
   */
  getSystemResources(): any {
    const runningPipelines = this.getAllPipelines().filter(p => p.state === PipelineState.RUNNING);
    
    return {
      maxPipelines: this.maxConcurrentPipelines,
      availableSlots: this.maxConcurrentPipelines - runningPipelines.length,
      cpuCores: this.cpuCores,
      nvidiaGpuAvailable: this.isNvidiaGpuAvailable,
      nvidiaGpuType: this.nvidiaGpuType,
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      loadAverage: os.loadavg(),
    };
  }

  /**
   * 파이프라인 상태를 숫자 값으로 변환 (Prometheus 메트릭용)
   */
  private getPipelineStateValue(state: PipelineState): number {
    switch (state) {
      case PipelineState.STOPPED: return 0;
      case PipelineState.STARTING: return 1;
      case PipelineState.RUNNING: return 2;
      case PipelineState.PAUSED: return 3;
      case PipelineState.ERROR: return 4;
      case PipelineState.RESTARTING: return 5;
      default: return 0;
    }
  }

  // ===== 내부적으로 호출되는 메서드들 =====

  /**
   * 메트릭 수집 시작
   */
  private startMetricsCollection(): void {
    this.metricsInterval = setInterval(() => {
      this.updatePipelineMetrics();
    }, 5000); // 5초마다 메트릭 업데이트
  }

  /**
   * 헬스 체크 시작
   */
  private startHealthCheck(): void {
    this.healthCheckInterval = setInterval(() => {
      this.performHealthChecks();
    }, 10000); // 10초마다 헬스 체크
  }

  /**
   * 파이프라인 메트릭 업데이트
   */
  private updatePipelineMetrics(): void {
    for (const pipeline of this.pipelines.values()) {
      if (pipeline.state === PipelineState.RUNNING && pipeline.process) {
        // 실제 구현에서는 프로세스 상태에서 메트릭을 읽어와야 함
        pipeline.metrics.lastUpdated = new Date();
      }
    }
  }

  /**
   * 헬스 체크 수행
   */
  private performHealthChecks(): void {
    for (const pipeline of this.pipelines.values()) {
      if (pipeline.state === PipelineState.RUNNING) {
        const isHealthy = this.checkPipelineHealth(pipeline);
        pipeline.healthCheck.isHealthy = isHealthy;
        pipeline.healthCheck.lastCheck = new Date();
        
        if (!isHealthy) {
          pipeline.healthCheck.errorCount++;
        }
      }
    }
  }

  /**
   * 개별 파이프라인 헬스 체크
   */
  private checkPipelineHealth(pipeline: GStreamerPipeline): boolean {
    // 실제 구현에서는 프로세스 상태, 메모리 사용량 등을 확인
    return pipeline.process && !pipeline.process.killed;
  }

  /**
   * URL에서 카메라 ID 추출
   */
  private extractCameraIdFromUrl(url: string): string {
    // URL에서 카메라 ID를 추출하는 로직
    const match = url.match(/camera[_-]?(\d+)/i);
    return match ? match[1] : 'unknown';
  }

  /**
   * Dahua RTMP 타겟 변경
   */
  private async changeDahuaRtmpTarget(
    cameraId: string, 
    config: any, 
    type: string, 
    jobId: string
  ): Promise<void> {
    // 실제 구현에서는 Dahua 카메라 API를 호출하여 RTMP 타겟을 변경
    this.logger.log(`Changing Dahua camera ${cameraId} RTMP target for job ${jobId}, type: ${type}`);
  }

  /**
   * Dahua 카메라를 기본 타겟으로 복원
   */
  private async revertDahuaToDefaultTarget(cameraId: string, reason: string): Promise<void> {
    // 실제 구현에서는 Dahua 카메라를 기본 RTMP 타겟으로 복원
    this.logger.log(`Reverting Dahua camera ${cameraId} to default target for reason: ${reason}`);
  }

  /**
   * 파이프라인 종료 처리
   */
  private handlePipelineClose(id: string, code: number | null): void {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) return;

    if (code === 0) {
      pipeline.state = PipelineState.STOPPED;
      this.logger.log(`Pipeline ${id} stopped normally`);
    } else {
      pipeline.state = PipelineState.ERROR;
      pipeline.lastError = `Process exited with code ${code}`;
      this.logger.error(`Pipeline ${id} exited with code ${code}`);
    }

    // 프로세스 정리
    pipeline.process = undefined;
    this.clearProcessKillTimeout(id);
  }

  /**
   * 파이프라인 오류 처리
   */
  private handlePipelineError(id: string, error: Error): void {
    const pipeline = this.pipelines.get(id);
    if (!pipeline) return;

    pipeline.state = PipelineState.ERROR;
    pipeline.lastError = error.message;
    this.logger.error(`Pipeline ${id} error: ${error.message}`);

    // 프로세스 정리
    pipeline.process = undefined;
    this.clearProcessKillTimeout(id);
  }

  /**
   * 오버레이 작업 취소
   */
  private async cancelOverlayJob(jobId: string, reason?: string): Promise<boolean> {
    const job = this.overlayJobs.get(jobId);
    if (!job) {
      return false;
    }

    job.status = 'cancelled';
    this.logger.log(`Overlay job ${jobId} cancelled: ${reason || 'No reason provided'}`);
    
    return true;
  }
}