import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Redis 서비스 인터페이스
 * 
 * Redis 관련 비즈니스 로직을 정의하는 인터페이스입니다.
 */
export interface IRedisService {
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  get(key: string): Promise<string | null>;
  del(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  expire(key: string, ttlSeconds: number): Promise<void>;
  keys(pattern: string): Promise<string[]>;
}

/**
 * Redis 서비스
 * 
 * Redis 데이터베이스와의 상호작용을 처리하는 서비스입니다.
 * 토큰 블랙리스트, 캐싱, 세션 저장 등의 기능을 제공합니다.
 * 
 * @Injectable RedisService
 * @implements IRedisService
 */
@Injectable()
export class RedisService implements IRedisService, OnModuleInit, OnModuleDestroy {
  private redisClient: any = null;
  private isConnected = false;

  constructor(private readonly configService: ConfigService) {}

  /**
   * 모듈 초기화 시 Redis 연결을 설정합니다.
   */
  async onModuleInit() {
    try {
      // Redis 클라이언트 초기화 (실제 구현에서는 redis 패키지 사용)
      // const redis = require('redis');
      // this.redisClient = redis.createClient({
      //   host: this.configService.get('redis.host', 'localhost'),
      //   port: this.configService.get('redis.port', 6379),
      //   password: this.configService.get('redis.password'),
      // });
      
      // 현재는 메모리 기반 구현 (개발용)
      this.redisClient = new Map();
      this.isConnected = true;
      
      console.log('Redis service initialized (memory-based)');
    } catch (error) {
      console.error('Failed to initialize Redis service:', error);
      this.isConnected = false;
    }
  }

  /**
   * 모듈 종료 시 Redis 연결을 정리합니다.
   */
  async onModuleDestroy() {
    try {
      if (this.redisClient && typeof this.redisClient.quit === 'function') {
        await this.redisClient.quit();
      }
      this.isConnected = false;
      console.log('Redis service disconnected');
    } catch (error) {
      console.error('Failed to disconnect Redis service:', error);
    }
  }

  /**
   * Redis에 키-값을 저장합니다.
   * 
   * @param key 저장할 키
   * @param value 저장할 값
   * @param ttlSeconds TTL (Time To Live) 초 단위
   */
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis service is not connected');
      }

      if (this.redisClient instanceof Map) {
        // 메모리 기반 구현
        this.redisClient.set(key, value);
        if (ttlSeconds) {
          setTimeout(() => {
            this.redisClient.delete(key);
          }, ttlSeconds * 1000);
        }
      } else {
        // 실제 Redis 구현
        if (ttlSeconds) {
          await this.redisClient.setex(key, ttlSeconds, value);
        } else {
          await this.redisClient.set(key, value);
        }
      }
    } catch (error) {
      throw new Error(`Failed to set Redis key: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Redis에서 값을 조회합니다.
   * 
   * @param key 조회할 키
   * @returns 저장된 값 또는 null
   */
  async get(key: string): Promise<string | null> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis service is not connected');
      }

      if (this.redisClient instanceof Map) {
        // 메모리 기반 구현
        return this.redisClient.get(key) || null;
      } else {
        // 실제 Redis 구현
        const value = await this.redisClient.get(key);
        return value || null;
      }
    } catch (error) {
      throw new Error(`Failed to get Redis key: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Redis에서 키를 삭제합니다.
   * 
   * @param key 삭제할 키
   */
  async del(key: string): Promise<void> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis service is not connected');
      }

      if (this.redisClient instanceof Map) {
        // 메모리 기반 구현
        this.redisClient.delete(key);
      } else {
        // 실제 Redis 구현
        await this.redisClient.del(key);
      }
    } catch (error) {
      throw new Error(`Failed to delete Redis key: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Redis에서 키의 존재 여부를 확인합니다.
   * 
   * @param key 확인할 키
   * @returns 키 존재 여부
   */
  async exists(key: string): Promise<boolean> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis service is not connected');
      }

      if (this.redisClient instanceof Map) {
        // 메모리 기반 구현
        return this.redisClient.has(key);
      } else {
        // 실제 Redis 구현
        const result = await this.redisClient.exists(key);
        return result === 1;
      }
    } catch (error) {
      throw new Error(`Failed to check Redis key existence: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Redis 키의 TTL을 설정합니다.
   * 
   * @param key TTL을 설정할 키
   * @param ttlSeconds TTL 초 단위
   */
  async expire(key: string, ttlSeconds: number): Promise<void> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis service is not connected');
      }

      if (this.redisClient instanceof Map) {
        // 메모리 기반 구현에서는 이미 set에서 처리됨
        return;
      } else {
        // 실제 Redis 구현
        await this.redisClient.expire(key, ttlSeconds);
      }
    } catch (error) {
      throw new Error(`Failed to set Redis key TTL: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 패턴에 맞는 키들을 조회합니다.
   * 
   * @param pattern 검색할 패턴
   * @returns 매칭되는 키 목록
   */
  async keys(pattern: string): Promise<string[]> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis service is not connected');
      }

      if (this.redisClient instanceof Map) {
        // 메모리 기반 구현
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        return Array.from(this.redisClient.keys()).filter(key => regex.test(key));
      } else {
        // 실제 Redis 구현
        return await this.redisClient.keys(pattern);
      }
    } catch (error) {
      throw new Error(`Failed to get Redis keys: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Redis 연결 상태를 확인합니다.
   * 
   * @returns 연결 상태
   */
  isRedisConnected(): boolean {
    return this.isConnected;
  }

  /**
   * 토큰 블랙리스트 키를 생성합니다.
   * 
   * @param token 토큰
   * @returns 블랙리스트 키
   */
  private getBlacklistKey(token: string): string {
    return `blacklist:token:${token}`;
  }

  /**
   * 토큰을 블랙리스트에 추가합니다.
   * 
   * @param token 블랙리스트에 추가할 토큰
   * @param expiresAt 토큰 만료 시간
   */
  async addToBlacklist(token: string, expiresAt: Date): Promise<void> {
    try {
      const key = this.getBlacklistKey(token);
      const ttlSeconds = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
      
      if (ttlSeconds > 0) {
        await this.set(key, 'blacklisted', ttlSeconds);
      }
    } catch (error) {
      throw new Error(`Failed to add token to blacklist: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 토큰이 블랙리스트에 있는지 확인합니다.
   * 
   * @param token 확인할 토큰
   * @returns 블랙리스트 여부
   */
  async isTokenBlacklisted(token: string): Promise<boolean> {
    try {
      const key = this.getBlacklistKey(token);
      return await this.exists(key);
    } catch (error) {
      throw new Error(`Failed to check token blacklist: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 토큰을 블랙리스트에서 제거합니다.
   * 
   * @param token 제거할 토큰
   */
  async removeFromBlacklist(token: string): Promise<void> {
    try {
      const key = this.getBlacklistKey(token);
      await this.del(key);
    } catch (error) {
      throw new Error(`Failed to remove token from blacklist: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
