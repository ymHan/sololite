/**
 * Redis 서비스
 * 
 * Redis TTL을 사용한 워커 레지스트리/헬스 수집을 담당합니다.
 * - 워커 등록 및 TTL 관리
 * - 헬스체크 상태 저장
 * - 세션 정보 관리
 * - 분배 정책 데이터 저장
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * 워커 등록 정보
 */
export interface WorkerRegistration {
  workerId: string;
  workerName: string;
  endpoint: string;
  maxConcurrentJobs: number;
  capabilities: string[];
  registeredAt: string;
  lastHeartbeat: string;
  status: 'online' | 'offline' | 'draining' | 'cooldown';
  currentJobs: number;
  cpuUsage: number;
  memoryUsage: number;
}

/**
 * 워커 헬스체크 정보
 */
export interface WorkerHealthCheck {
  workerId: string;
  timestamp: string;
  status: 'healthy' | 'unhealthy' | 'warning';
  metrics: {
    cpuUsage: number;
    memoryUsage: number;
    currentJobs: number;
    uptime: number;
  };
  lastSeen: string;
}

/**
 * 세션 정보
 */
export interface SessionInfo {
  sessionId: string;
  cameraId: string;
  destination: 'wowza' | 'worker';
  assignedServer: string;
  assignedWorker?: string;
  createdAt: string;
  lastActivity: string;
  overlayEnabled: boolean;
  sticky: boolean;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private redis: Redis;
  
  // ===== Redis 키 패턴 =====
  private readonly WORKER_REGISTRATION_KEY = 'fos:worker:registration:';
  private readonly WORKER_HEALTH_KEY = 'fos:worker:health:';
  private readonly WORKER_LIST_KEY = 'fos:worker:list';
  private readonly SESSION_KEY = 'fos:session:';
  private readonly SESSION_LIST_KEY = 'fos:session:list';
  private readonly HASH_RING_KEY = 'fos:hash:ring';
  private readonly SERVER_STATUS_KEY = 'fos:server:status:';

  constructor(private configService: ConfigService) {}

  /**
   * 모듈 초기화 시 호출되는 메서드
   */
  async onModuleInit() {
    this.logger.log('Initializing Redis service...');
    
    try {
      this.redis = new Redis({
        host: this.configService.get<string>('environment.redisHost'),
        port: this.configService.get<number>('environment.redisPort'),
        db: this.configService.get<number>('environment.redisDb'),
        password: this.configService.get<string>('environment.redisPassword') || undefined,
        connectTimeout: this.configService.get<number>('environment.redisConnectTimeout'),
        commandTimeout: this.configService.get<number>('environment.redisCommandTimeout'),
        maxRetriesPerRequest: 3,
        enableOfflineQueue: false,
      });

      // Redis 연결 이벤트 리스너
      this.redis.on('connect', () => {
        this.logger.log('Connected to Redis');
      });

      this.redis.on('error', (error) => {
        this.logger.error(`Redis connection error: ${error.message}`);
      });

      this.redis.on('ready', () => {
        this.logger.log('Redis is ready');
      });

      // 연결 테스트
      await this.redis.ping();
      this.logger.log('Redis service initialized successfully');
      
    } catch (error) {
      this.logger.error(`Failed to initialize Redis service: ${error.message}`);
      throw error;
    }
  }

  /**
   * 모듈 종료 시 호출되는 메서드
   */
  async onModuleDestroy() {
    this.logger.log('Shutting down Redis service...');
    
    if (this.redis) {
      await this.redis.quit();
      this.logger.log('Redis service shutdown complete');
    }
  }

  // ===== 워커 등록 관리 =====

  /**
   * 워커 등록
   * 
   * @param workerId 워커 ID
   * @param registration 워커 등록 정보
   * @returns 등록 성공 여부
   */
  async registerWorker(workerId: string, registration: Omit<WorkerRegistration, 'registeredAt' | 'lastHeartbeat'>): Promise<boolean> {
    try {
      const ttl = this.configService.get<number>('environment.workerRegistrationTtl');
      const now = new Date().toISOString();
      
      const fullRegistration: WorkerRegistration = {
        ...registration,
        registeredAt: now,
        lastHeartbeat: now,
      };

      // 워커 등록 정보 저장 (TTL 적용)
      await this.redis.setex(
        `${this.WORKER_REGISTRATION_KEY}${workerId}`,
        ttl,
        JSON.stringify(fullRegistration)
      );

      // 워커 목록에 추가
      await this.redis.sadd(this.WORKER_LIST_KEY, workerId);
      
      // 워커 목록 TTL 설정 (등록 TTL보다 길게)
      await this.redis.expire(this.WORKER_LIST_KEY, ttl + 60);

      this.logger.log(`Worker ${workerId} registered successfully with TTL ${ttl}s`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to register worker ${workerId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 워커 등록 해제
   * 
   * @param workerId 워커 ID
   * @returns 해제 성공 여부
   */
  async unregisterWorker(workerId: string): Promise<boolean> {
    try {
      // 워커 등록 정보 삭제
      await this.redis.del(`${this.WORKER_REGISTRATION_KEY}${workerId}`);
      
      // 워커 헬스체크 정보 삭제
      await this.redis.del(`${this.WORKER_HEALTH_KEY}${workerId}`);
      
      // 워커 목록에서 제거
      await this.redis.srem(this.WORKER_LIST_KEY, workerId);
      
      this.logger.log(`Worker ${workerId} unregistered successfully`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to unregister worker ${workerId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 워커 등록 정보 조회
   * 
   * @param workerId 워커 ID
   * @returns 워커 등록 정보 또는 null
   */
  async getWorkerRegistration(workerId: string): Promise<WorkerRegistration | null> {
    try {
      const data = await this.redis.get(`${this.WORKER_REGISTRATION_KEY}${workerId}`);
      if (!data) return null;
      
      return JSON.parse(data) as WorkerRegistration;
    } catch (error) {
      this.logger.error(`Failed to get worker registration ${workerId}: ${error.message}`);
      return null;
    }
  }

  /**
   * 모든 워커 등록 정보 조회
   * 
   * @returns 워커 등록 정보 맵
   */
  async getAllWorkerRegistrations(): Promise<Map<string, WorkerRegistration>> {
    try {
      const workerIds = await this.redis.smembers(this.WORKER_LIST_KEY);
      const registrations = new Map<string, WorkerRegistration>();
      
      for (const workerId of workerIds) {
        const registration = await this.getWorkerRegistration(workerId);
        if (registration) {
          registrations.set(workerId, registration);
        }
      }
      
      return registrations;
    } catch (error) {
      this.logger.error(`Failed to get all worker registrations: ${error.message}`);
      return new Map();
    }
  }

  // ===== 워커 헬스체크 관리 =====

  /**
   * 워커 헬스체크 업데이트
   * 
   * @param workerId 워커 ID
   * @param healthCheck 헬스체크 정보
   * @returns 업데이트 성공 여부
   */
  async updateWorkerHealth(workerId: string, healthCheck: Omit<WorkerHealthCheck, 'timestamp'>): Promise<boolean> {
    try {
      const ttl = this.configService.get<number>('environment.workerHealthCheckTtl');
      const now = new Date().toISOString();
      
      const fullHealthCheck: WorkerHealthCheck = {
        ...healthCheck,
        timestamp: now,
      };

      // 헬스체크 정보 저장 (TTL 적용)
      await this.redis.setex(
        `${this.WORKER_HEALTH_KEY}${workerId}`,
        ttl,
        JSON.stringify(fullHealthCheck)
      );

      // 등록 정보의 lastHeartbeat 업데이트
      const registration = await this.getWorkerRegistration(workerId);
      if (registration) {
        registration.lastHeartbeat = now;
        await this.redis.setex(
          `${this.WORKER_REGISTRATION_KEY}${workerId}`,
          this.configService.get<number>('environment.workerRegistrationTtl'),
          JSON.stringify(registration)
        );
      }

      this.logger.debug(`Worker ${workerId} health updated with TTL ${ttl}s`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to update worker health ${workerId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 워커 헬스체크 정보 조회
   * 
   * @param workerId 워커 ID
   * @returns 헬스체크 정보 또는 null
   */
  async getWorkerHealth(workerId: string): Promise<WorkerHealthCheck | null> {
    try {
      const data = await this.redis.get(`${this.WORKER_HEALTH_KEY}${workerId}`);
      if (!data) return null;
      
      return JSON.parse(data) as WorkerHealthCheck;
    } catch (error) {
      this.logger.error(`Failed to get worker health ${workerId}: ${error.message}`);
      return null;
    }
  }

  /**
   * 오프라인 워커 정리
   * 
   * @returns 정리된 워커 ID 목록
   */
  async cleanupOfflineWorkers(): Promise<string[]> {
    try {
      const offlineThreshold = this.configService.get<number>('environment.workerOfflineThreshold');
      const workerIds = await this.redis.smembers(this.WORKER_LIST_KEY);
      const offlineWorkers: string[] = [];
      
      for (const workerId of workerIds) {
        const health = await this.getWorkerHealth(workerId);
        if (!health) continue;
        
        const lastSeen = new Date(health.lastSeen);
        const now = new Date();
        const diffSeconds = (now.getTime() - lastSeen.getTime()) / 1000;
        
        if (diffSeconds > offlineThreshold) {
          offlineWorkers.push(workerId);
          await this.unregisterWorker(workerId);
        }
      }
      
      if (offlineWorkers.length > 0) {
        this.logger.log(`Cleaned up ${offlineWorkers.length} offline workers: ${offlineWorkers.join(', ')}`);
      }
      
      return offlineWorkers;
    } catch (error) {
      this.logger.error(`Failed to cleanup offline workers: ${error.message}`);
      return [];
    }
  }

  // ===== 세션 관리 =====

  /**
   * 세션 생성
   * 
   * @param sessionId 세션 ID
   * @param sessionInfo 세션 정보
   * @returns 생성 성공 여부
   */
  async createSession(sessionId: string, sessionInfo: Omit<SessionInfo, 'createdAt' | 'lastActivity'>): Promise<boolean> {
    try {
      const ttl = this.configService.get<number>('environment.sessionTtl');
      const now = new Date().toISOString();
      
      const fullSessionInfo: SessionInfo = {
        ...sessionInfo,
        createdAt: now,
        lastActivity: now,
      };

      // 세션 정보 저장 (TTL 적용)
      await this.redis.setex(
        `${this.SESSION_KEY}${sessionId}`,
        ttl,
        JSON.stringify(fullSessionInfo)
      );

      // 세션 목록에 추가
      await this.redis.sadd(this.SESSION_LIST_KEY, sessionId);
      
      this.logger.log(`Session ${sessionId} created successfully with TTL ${ttl}s`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to create session ${sessionId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 세션 정보 조회
   * 
   * @param sessionId 세션 ID
   * @returns 세션 정보 또는 null
   */
  async getSession(sessionId: string): Promise<SessionInfo | null> {
    try {
      const data = await this.redis.get(`${this.SESSION_KEY}${sessionId}`);
      if (!data) return null;
      
      return JSON.parse(data) as SessionInfo;
    } catch (error) {
      this.logger.error(`Failed to get session ${sessionId}: ${error.message}`);
      return null;
    }
  }

  /**
   * 세션 활동 업데이트
   * 
   * @param sessionId 세션 ID
   * @returns 업데이트 성공 여부
   */
  async updateSessionActivity(sessionId: string): Promise<boolean> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) return false;
      
      session.lastActivity = new Date().toISOString();
      
      const ttl = this.configService.get<number>('environment.sessionTtl');
      await this.redis.setex(
        `${this.SESSION_KEY}${sessionId}`,
        ttl,
        JSON.stringify(session)
      );
      
      return true;
    } catch (error) {
      this.logger.error(`Failed to update session activity ${sessionId}: ${error.message}`);
      return false;
    }
  }

  /**
   * 세션 삭제
   * 
   * @param sessionId 세션 ID
   * @returns 삭제 성공 여부
   */
  async deleteSession(sessionId: string): Promise<boolean> {
    try {
      await this.redis.del(`${this.SESSION_KEY}${sessionId}`);
      await this.redis.srem(this.SESSION_LIST_KEY, sessionId);
      
      this.logger.log(`Session ${sessionId} deleted successfully`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to delete session ${sessionId}: ${error.message}`);
      return false;
    }
  }

  // ===== 유틸리티 메서드 =====

  /**
   * Redis 연결 상태 확인
   * 
   * @returns 연결 상태
   */
  async isConnected(): Promise<boolean> {
    try {
      await this.redis.ping();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Redis 키 삭제
   * 
   * @param pattern 키 패턴
   * @returns 삭제된 키 수
   */
  async deleteKeysByPattern(pattern: string): Promise<number> {
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
      return keys.length;
    } catch (error) {
      this.logger.error(`Failed to delete keys by pattern ${pattern}: ${error.message}`);
      return 0;
    }
  }

  /**
   * Redis 통계 정보
   * 
   * @returns Redis 통계 정보
   */
  async getRedisStats(): Promise<any> {
    try {
      const info = await this.redis.info();
      
      return {
        info: info.split('\r\n').reduce((acc: any, line: string) => {
          const [key, value] = line.split(':');
          if (key && value) acc[key] = value;
          return acc;
        }, {}),
        connectedClients: await this.redis.client('LIST'),
      };
    } catch (error) {
      this.logger.error(`Failed to get Redis stats: ${error.message}`);
      return {};
    }
  }
}
