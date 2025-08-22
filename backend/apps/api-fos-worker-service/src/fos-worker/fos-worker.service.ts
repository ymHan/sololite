/**
 * FOS Worker 메인 서비스
 * 
 * 이 서비스는 FOS Worker의 핵심 기능을 담당합니다.
 * - FOS Controller와의 통신
 * - Worker 상태 관리
 * - 작업 할당 및 모니터링
 * - 헬스 체크 및 상태 보고
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';

/**
 * Worker 상태 정보
 */
export interface WorkerStatus {
  workerId: string;
  workerName: string;
  status: 'idle' | 'busy' | 'offline';
  currentJobs: number;
  maxJobs: number;
  cpuUsage: number;
  memoryUsage: number;
  lastHeartbeat: string;
  uptime: number;
}

@Injectable()
export class FosWorkerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FosWorkerService.name);
  
  // ===== Worker 상태 관리 =====
  private workerId: string;
  private workerName: string;
  private maxConcurrentJobs: number;
  private currentJobs: number = 0;
  private startTime: number = Date.now();
  private isRegistered: boolean = false;
  
  // ===== FOS Controller 연결 =====
  private fosControllerEndpoint: string;
  private heartbeatInterval: NodeJS.Timeout;
  private registrationInterval: NodeJS.Timeout;

  constructor(private configService: ConfigService) {
    this.workerId = this.configService.get<string>('environment.workerId');
    this.workerName = this.configService.get<string>('environment.workerName');
    this.maxConcurrentJobs = this.configService.get<number>('environment.maxConcurrentJobs');
    this.fosControllerEndpoint = this.configService.get<string>('environment.fosControllerEndpoint');
  }

  /**
   * 모듈 초기화 시 호출되는 메서드
   */
  async onModuleInit() {
    this.logger.log(`FOS Worker Service initializing...`);
    this.logger.log(`Worker ID: ${this.workerId}`);
    this.logger.log(`Worker Name: ${this.workerName}`);
    this.logger.log(`Max Concurrent Jobs: ${this.maxConcurrentJobs}`);
    
    // FOS Controller에 등록
    await this.registerWithController();
    
    // 정기적인 등록 시도 시작
    this.startRegistrationRetry();
    
    // 정기적인 헬스 체크 시작
    this.startHeartbeat();
    
    this.logger.log('FOS Worker Service initialized successfully');
  }

  /**
   * 모듈 종료 시 호출되는 메서드
   */
  async onModuleDestroy() {
    this.logger.log('FOS Worker Service shutting down...');
    
    // FOS Controller에서 등록 해제
    await this.unregisterFromController();
    
    // 타이머 정리
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    if (this.registrationInterval) {
      clearInterval(this.registrationInterval);
    }
    
    this.logger.log('FOS Worker Service shutdown complete');
  }

  /**
   * FOS Controller에 Worker 등록
   */
  private async registerWithController(): Promise<boolean> {
    try {
      const response = await fetch(`${this.fosControllerEndpoint}/api/fos-worker/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workerId: this.workerId,
          workerName: this.workerName,
          endpoint: `http://localhost:${this.configService.get('environment.port')}`,
          maxConcurrentJobs: this.maxConcurrentJobs,
          capabilities: ['overlay', 'rtmp', 'gstreamer'],
        }),
      });

      if (response.ok) {
        this.isRegistered = true;
        this.logger.log('Successfully registered with FOS Controller');
        return true;
      } else {
        this.logger.warn(`Failed to register with FOS Controller: ${response.status}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`Error registering with FOS Controller: ${error.message}`);
      return false;
    }
  }

  /**
   * FOS Controller에서 Worker 등록 해제
   */
  private async unregisterFromController(): Promise<void> {
    try {
      await fetch(`${this.fosControllerEndpoint}/api/fos-worker/unregister`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workerId: this.workerId,
        }),
      });
      
      this.isRegistered = false;
      this.logger.log('Successfully unregistered from FOS Controller');
    } catch (error) {
      this.logger.error(`Error unregistering from FOS Controller: ${error.message}`);
    }
  }

  /**
   * 정기적인 등록 재시도 시작
   */
  private startRegistrationRetry(): void {
    this.registrationInterval = setInterval(async () => {
      if (!this.isRegistered) {
        this.logger.log('Attempting to re-register with FOS Controller...');
        await this.registerWithController();
      }
    }, 30000); // 30초마다 시도
  }

  /**
   * 정기적인 헬스 체크 시작
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(async () => {
      if (this.isRegistered) {
        await this.sendHeartbeat();
      }
    }, 10000); // 10초마다 전송
  }

  /**
   * FOS Controller에 헬스 체크 전송
   */
  private async sendHeartbeat(): Promise<void> {
    try {
      const status = this.getWorkerStatus();
      
      await fetch(`${this.fosControllerEndpoint}/api/fos-worker/heartbeat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(status),
      });
    } catch (error) {
      this.logger.error(`Error sending heartbeat: ${error.message}`);
    }
  }

  /**
   * Worker 상태 정보 조회
   */
  getWorkerStatus(): WorkerStatus {
    const uptime = Date.now() - this.startTime;
    
    return {
      workerId: this.workerId,
      workerName: this.workerName,
      status: this.getCurrentStatus(),
      currentJobs: this.currentJobs,
      maxJobs: this.maxConcurrentJobs,
      cpuUsage: this.getCpuUsage(),
      memoryUsage: this.getMemoryUsage(),
      lastHeartbeat: new Date().toISOString(),
      uptime: Math.floor(uptime / 1000), // 초 단위
    };
  }

  /**
   * 현재 Worker 상태 판단
   */
  private getCurrentStatus(): 'idle' | 'busy' | 'offline' {
    if (this.currentJobs === 0) {
      return 'idle';
    } else if (this.currentJobs >= this.maxConcurrentJobs) {
      return 'busy';
    } else {
      return 'busy';
    }
  }

  /**
   * CPU 사용률 조회 (시스템 정보에서)
   */
  private getCpuUsage(): number {
    // 실제 구현에서는 시스템 모니터링 라이브러리 사용
    // 예: systeminformation, os-utils 등
    return Math.random() * 100; // 임시 구현
  }

  /**
   * 메모리 사용률 조회 (시스템 정보에서)
   */
  private getMemoryUsage(): number {
    // 실제 구현에서는 시스템 모니터링 라이브러리 사용
    const used = process.memoryUsage();
    return (used.heapUsed / used.heapTotal) * 100;
  }

  /**
   * 작업 할당 가능 여부 확인
   */
  canAcceptJob(): boolean {
    return this.currentJobs < this.maxConcurrentJobs;
  }

  /**
   * 작업 시작
   */
  startJob(): boolean {
    if (this.canAcceptJob()) {
      this.currentJobs++;
      this.logger.debug(`Job started. Current jobs: ${this.currentJobs}`);
      return true;
    }
    return false;
  }

  /**
   * 작업 완료
   */
  completeJob(): void {
    if (this.currentJobs > 0) {
      this.currentJobs--;
      this.logger.debug(`Job completed. Current jobs: ${this.currentJobs}`);
    }
  }

  /**
   * Worker 정보 조회
   */
  getWorkerInfo() {
    return {
      workerId: this.workerId,
      workerName: this.workerName,
      maxConcurrentJobs: this.maxConcurrentJobs,
      isRegistered: this.isRegistered,
      fosControllerEndpoint: this.fosControllerEndpoint,
    };
  }

  /**
   * 정기적인 상태 정리 (매시간)
   */
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupWorkerStatus() {
    this.logger.debug('Performing worker status cleanup...');
    
    // 오래된 작업 상태 정리
    // 시스템 리소스 정리
    // 로그 파일 정리 등
    
    this.logger.debug('Worker status cleanup completed');
  }
}
