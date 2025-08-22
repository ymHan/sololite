/**
 * Redis 워커 레지스트리 서비스
 * 
 * 워커 노드를 Redis에 등록하고 주기적으로 heartbeat를 갱신
 * - TTL 기반 자동 만료로 오프라인 워커 감지
 * - 컨트롤러의 수평 확장 및 재시작 대비
 * - 중복 등록 방지 및 장애 복구
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { EventEmitter } from 'events';
import * as os from 'os';

/**
 * 워커 노드 정보
 */
export interface WorkerNode {
  id: string;
  name: string;
  endpoint: string;
  hostname: string;
  ipAddress: string;
  port: number;
  version: string;
  capabilities: string[];
  status: 'online' | 'offline' | 'busy' | 'maintenance';
  lastHeartbeat: Date;
  registeredAt: Date;
  metadata: Record<string, any>;
}

/**
 * 워커 등록 요청
 */
export interface WorkerRegistrationRequest {
  id: string;
  name: string;
  endpoint: string;
  port: number;
  version: string;
  capabilities: string[];
  metadata?: Record<string, any>;
}

/**
 * 워커 상태 업데이트
 */
export interface WorkerStatusUpdate {
  status: 'online' | 'offline' | 'busy' | 'maintenance';
  metadata?: Record<string, any>;
}

@Injectable()
export class WorkerRegistryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WorkerRegistryService.name);
  private readonly eventEmitter = new EventEmitter();
  
  // Redis 클라이언트
  private redis: Redis;
  private redisKeyPrefix: string = 'fos:worker:';
  private heartbeatInterval: NodeJS.Timeout;
  private heartbeatTtl: number = 30; // 30초 TTL
  
  // 워커 정보
  private workerInfo: WorkerNode;
  private isRegistered: boolean = false;
  
  // 설정
  private heartbeatIntervalMs: number = 15000; // 15초마다 heartbeat
  private registrationRetryDelay: number = 5000; // 5초 재시도 지연
  private maxRegistrationRetries: number = 3;

  constructor(private configService: ConfigService) {
    // Redis 연결 설정
    this.redis = new Redis({
      host: this.configService.get<string>('redis.host') || 'localhost',
      port: this.configService.get<number>('redis.port') || 6379,
      password: this.configService.get<string>('redis.password'),
      db: this.configService.get<number>('redis.db') || 0,
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });

    // 워커 정보 초기화
    this.workerInfo = this.initializeWorkerInfo();
  }

  /**
   * 모듈 초기화
   */
  async onModuleInit() {
    this.logger.log('Initializing worker registry service...');
    
    try {
      // Redis 연결 확인
      await this.redis.ping();
      this.logger.log('Redis connection established');
      
      // 워커 등록
      await this.registerWorker();
      
      // Heartbeat 시작
      this.startHeartbeat();
      
      this.logger.log('Worker registry service initialized successfully');
      
    } catch (error) {
      this.logger.error(`Failed to initialize worker registry service: ${error.message}`);
      throw error;
    }
  }

  /**
   * 모듈 종료
   */
  async onModuleDestroy() {
    this.logger.log('Shutting down worker registry service...');
    
    // Heartbeat 중지
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    // 워커 등록 해제
    if (this.isRegistered) {
      await this.unregisterWorker();
    }
    
    // Redis 연결 종료
    await this.redis.quit();
    
    this.logger.log('Worker registry service shutdown complete');
  }

  /**
   * 워커 정보 초기화
   */
  private initializeWorkerInfo(): WorkerNode {
    const hostname = os.hostname();
    const networkInterfaces = os.networkInterfaces();
    
    // 기본 IP 주소 찾기
    let ipAddress = '127.0.0.1';
    for (const [name, interfaces] of Object.entries(networkInterfaces)) {
      if (name !== 'lo' && interfaces) {
        for (const iface of interfaces) {
          if (iface.family === 'IPv4' && !iface.internal) {
            ipAddress = iface.address;
            break;
          }
        }
        if (ipAddress !== '127.0.0.1') break;
      }
    }

    return {
      id: this.configService.get<string>('worker.id') || `worker_${hostname}_${Date.now()}`,
      name: this.configService.get<string>('worker.name') || `FOS Worker ${hostname}`,
      endpoint: this.configService.get<string>('worker.endpoint') || `http://${ipAddress}:3000`,
      hostname,
      ipAddress,
      port: this.configService.get<number>('worker.port') || 3000,
      version: this.configService.get<string>('worker.version') || '1.0.0',
      capabilities: this.configService.get<string[]>('worker.capabilities') || [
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
      },
    };
  }

  /**
   * 워커 등록
   */
  async registerWorker(): Promise<boolean> {
    try {
      this.logger.log(`Registering worker: ${this.workerInfo.id}`);

      // 중복 등록 확인
      const existingWorker = await this.getWorker(this.workerInfo.id);
      if (existingWorker) {
        this.logger.warn(`Worker ${this.workerInfo.id} already exists, updating registration`);
        await this.unregisterWorker();
      }

      // Redis에 워커 정보 저장
      const workerKey = `${this.redisKeyPrefix}${this.workerInfo.id}`;
      const workerData = JSON.stringify(this.workerInfo);
      
      // TTL과 함께 저장
      await this.redis.setex(workerKey, this.heartbeatTtl, workerData);
      
      // 워커 목록에 추가
      await this.redis.sadd(`${this.redisKeyPrefix}list`, this.workerInfo.id);
      
      // 워커 상태 해시에 저장
      await this.redis.hset(
        `${this.redisKeyPrefix}status`,
        this.workerInfo.id,
        JSON.stringify({
          status: this.workerInfo.status,
          lastHeartbeat: this.workerInfo.lastHeartbeat.toISOString(),
          endpoint: this.workerInfo.endpoint,
          capabilities: this.workerInfo.capabilities,
        })
      );
      
      // 워커 메타데이터 해시에 저장
      await this.redis.hset(
        `${this.redisKeyPrefix}metadata`,
        this.workerInfo.id,
        JSON.stringify(this.workerInfo.metadata)
      );

      this.isRegistered = true;
      this.logger.log(`Worker ${this.workerInfo.id} registered successfully`);
      
      // 이벤트 발생
      this.eventEmitter.emit('workerRegistered', this.workerInfo);
      
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to register worker: ${error.message}`);
      return false;
    }
  }

  /**
   * 워커 등록 해제
   */
  async unregisterWorker(): Promise<boolean> {
    try {
      if (!this.isRegistered) {
        return true;
      }

      this.logger.log(`Unregistering worker: ${this.workerInfo.id}`);

      const workerKey = `${this.redisKeyPrefix}${this.workerInfo.id}`;
      
      // 워커 정보 삭제
      await this.redis.del(workerKey);
      
      // 워커 목록에서 제거
      await this.redis.srem(`${this.redisKeyPrefix}list`, this.workerInfo.id);
      
      // 워커 상태에서 제거
      await this.redis.hdel(`${this.redisKeyPrefix}status`, this.workerInfo.id);
      
      // 워커 메타데이터에서 제거
      await this.redis.hdel(`${this.redisKeyPrefix}metadata`, this.workerInfo.id);

      this.isRegistered = false;
      this.logger.log(`Worker ${this.workerInfo.id} unregistered successfully`);
      
      // 이벤트 발생
      this.eventEmitter.emit('workerUnregistered', this.workerInfo);
      
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to unregister worker: ${error.message}`);
      return false;
    }
  }

  /**
   * Heartbeat 시작
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(async () => {
      await this.updateHeartbeat();
    }, this.heartbeatIntervalMs);
    
    this.logger.log(`Heartbeat started with interval: ${this.heartbeatIntervalMs}ms`);
  }

  /**
   * Heartbeat 업데이트
   */
  private async updateHeartbeat(): Promise<void> {
    try {
      if (!this.isRegistered) {
        return;
      }

      // 현재 시간으로 heartbeat 업데이트
      this.workerInfo.lastHeartbeat = new Date();
      
      // Redis에 heartbeat 업데이트
      const workerKey = `${this.redisKeyPrefix}${this.workerInfo.id}`;
      const workerData = JSON.stringify(this.workerInfo);
      
      // TTL 갱신
      await this.redis.setex(workerKey, this.heartbeatTtl, workerData);
      
      // 상태 해시 업데이트
      await this.redis.hset(
        `${this.redisKeyPrefix}status`,
        this.workerInfo.id,
        JSON.stringify({
          status: this.workerInfo.status,
          lastHeartbeat: this.workerInfo.lastHeartbeat.toISOString(),
          endpoint: this.workerInfo.endpoint,
          capabilities: this.workerInfo.capabilities,
        })
      );
      
      // 메타데이터 업데이트
      this.workerInfo.metadata.uptime = process.uptime();
      this.workerInfo.metadata.memory = process.memoryUsage();
      
      await this.redis.hset(
        `${this.redisKeyPrefix}metadata`,
        this.workerInfo.id,
        JSON.stringify(this.workerInfo.metadata)
      );

      this.logger.debug(`Heartbeat updated for worker: ${this.workerInfo.id}`);
      
    } catch (error) {
      this.logger.error(`Failed to update heartbeat: ${error.message}`);
      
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
      // Redis 재연결
      await this.redis.disconnect();
      await this.redis.connect();
      
      // 워커 재등록
      if (!this.isRegistered) {
        await this.registerWorker();
      }
      
      this.logger.log('Redis reconnection successful');
      
    } catch (error) {
      this.logger.error(`Redis reconnection failed: ${error.message}`);
      
      // 지연 후 재시도
      setTimeout(async () => {
        await this.handleRedisConnectionError();
      }, this.registrationRetryDelay);
    }
  }

  /**
   * 워커 상태 업데이트
   */
  async updateWorkerStatus(status: 'online' | 'offline' | 'busy' | 'maintenance', metadata?: Record<string, any>): Promise<boolean> {
    try {
      this.workerInfo.status = status;
      if (metadata) {
        this.workerInfo.metadata = { ...this.workerInfo.metadata, ...metadata };
      }

      // Redis에 상태 업데이트
      await this.redis.hset(
        `${this.redisKeyPrefix}status`,
        this.workerInfo.id,
        JSON.stringify({
          status: this.workerInfo.status,
          lastHeartbeat: this.workerInfo.lastHeartbeat.toISOString(),
          endpoint: this.workerInfo.endpoint,
          capabilities: this.workerInfo.capabilities,
        })
      );

      // 메타데이터 업데이트
      await this.redis.hset(
        `${this.redisKeyPrefix}metadata`,
        this.workerInfo.id,
        JSON.stringify(this.workerInfo.metadata)
      );

      this.logger.log(`Worker status updated to: ${status}`);
      
      // 이벤트 발생
      this.eventEmitter.emit('workerStatusChanged', {
        workerId: this.workerInfo.id,
        status,
        metadata,
      });
      
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to update worker status: ${error.message}`);
      return false;
    }
  }

  /**
   * 특정 워커 정보 조회
   */
  async getWorker(workerId: string): Promise<WorkerNode | null> {
    try {
      const workerKey = `${this.redisKeyPrefix}${workerId}`;
      const workerData = await this.redis.get(workerKey);
      
      if (!workerData) {
        return null;
      }
      
      return JSON.parse(workerData);
      
    } catch (error) {
      this.logger.error(`Failed to get worker ${workerId}: ${error.message}`);
      return null;
    }
  }

  /**
   * 모든 워커 목록 조회
   */
  async getAllWorkers(): Promise<WorkerNode[]> {
    try {
      const workerIds = await this.redis.smembers(`${this.redisKeyPrefix}list`);
      const workers: WorkerNode[] = [];
      
      for (const workerId of workerIds) {
        const worker = await this.getWorker(workerId);
        if (worker) {
          workers.push(worker);
        }
      }
      
      return workers;
      
    } catch (error) {
      this.logger.error(`Failed to get all workers: ${error.message}`);
      return [];
    }
  }

  /**
   * 온라인 워커 목록 조회
   */
  async getOnlineWorkers(): Promise<WorkerNode[]> {
    try {
      const allWorkers = await this.getAllWorkers();
      const now = new Date();
      const ttlMs = this.heartbeatTtl * 1000;
      
      return allWorkers.filter(worker => {
        const lastHeartbeat = new Date(worker.lastHeartbeat);
        return (now.getTime() - lastHeartbeat.getTime()) < ttlMs;
      });
      
    } catch (error) {
      this.logger.error(`Failed to get online workers: ${error.message}`);
      return [];
    }
  }

  /**
   * 특정 기능을 지원하는 워커 조회
   */
  async getWorkersByCapability(capability: string): Promise<WorkerNode[]> {
    try {
      const onlineWorkers = await this.getOnlineWorkers();
      return onlineWorkers.filter(worker => 
        worker.capabilities.includes(capability)
      );
      
    } catch (error) {
      this.logger.error(`Failed to get workers by capability ${capability}: ${error.message}`);
      return [];
    }
  }

  /**
   * 워커 통계 정보 조회
   */
  async getWorkerStats(): Promise<any> {
    try {
      const allWorkers = await this.getAllWorkers();
      const onlineWorkers = await this.getOnlineWorkers();
      
      const statusCounts = allWorkers.reduce((counts, worker) => {
        counts[worker.status] = (counts[worker.status] || 0) + 1;
        return counts;
      }, {} as Record<string, number>);
      
      const capabilityCounts = allWorkers.reduce((counts, worker) => {
        worker.capabilities.forEach(cap => {
          counts[cap] = (counts[cap] || 0) + 1;
        });
        return counts;
      }, {} as Record<string, number>);
      
      return {
        total: allWorkers.length,
        online: onlineWorkers.length,
        offline: allWorkers.length - onlineWorkers.length,
        statusDistribution: statusCounts,
        capabilityDistribution: capabilityCounts,
        lastUpdated: new Date(),
      };
      
    } catch (error) {
      this.logger.error(`Failed to get worker stats: ${error.message}`);
      return null;
    }
  }

  /**
   * 오프라인 워커 정리
   */
  async cleanupOfflineWorkers(): Promise<number> {
    try {
      const allWorkers = await this.getAllWorkers();
      const now = new Date();
      const ttlMs = this.heartbeatTtl * 1000;
      let cleanedCount = 0;
      
      for (const worker of allWorkers) {
        const lastHeartbeat = new Date(worker.lastHeartbeat);
        if ((now.getTime() - lastHeartbeat.getTime()) >= ttlMs) {
          // 오프라인 워커 제거
          await this.redis.del(`${this.redisKeyPrefix}${worker.id}`);
          await this.redis.srem(`${this.redisKeyPrefix}list`, worker.id);
          await this.redis.hdel(`${this.redisKeyPrefix}status`, worker.id);
          await this.redis.hdel(`${this.redisKeyPrefix}metadata`, worker.id);
          
          cleanedCount++;
          this.logger.log(`Cleaned up offline worker: ${worker.id}`);
        }
      }
      
      if (cleanedCount > 0) {
        this.logger.log(`Cleaned up ${cleanedCount} offline workers`);
      }
      
      return cleanedCount;
      
    } catch (error) {
      this.logger.error(`Failed to cleanup offline workers: ${error.message}`);
      return 0;
    }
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
      workerId: this.workerInfo.id,
      isRegistered: this.isRegistered,
      status: this.workerInfo.status,
      lastHeartbeat: this.workerInfo.lastHeartbeat,
      registeredAt: this.workerInfo.registeredAt,
      heartbeatInterval: this.heartbeatIntervalMs,
      heartbeatTtl: this.heartbeatTtl,
      redisConnected: this.redis.status === 'ready',
    };
  }
}
