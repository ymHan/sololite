import {
  Entity,
  Column,
  Index,
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * API 키 소유자 타입을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum OwnerType {
  /** 일반 사용자 */
  USER = 'user',
  /** 파트너 조직 */
  PARTNER = 'partner',
  /** 시스템 관리자 */
  SYSTEM = 'system',
  /** 마이크로서비스 */
  SERVICE = 'service',
  /** 관리자 */
  ADMIN = 'admin',
}

/**
 * API 키 엔티티
 * 
 * 시스템의 API 접근을 제어하는 API 키를 관리하는 엔티티입니다.
 * 소유자별로 키를 생성하고, 스코프 기반 권한 관리와
 * 사용량 제한, 만료 시간 등을 지원합니다.
 * 
 * @Entity api_keys
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const apiKey = new ApiKey();
 * apiKey.ownerType = OwnerType.PARTNER;
 * apiKey.ownerId = 'partner-123';
 * apiKey.scopes = ['read', 'write'];
 * apiKey.expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
 * ```
 */
@Entity('api_keys', { schema: 'security' })
@Index(['ownerType', 'ownerId'])
@Index(['isActive'])
@Index(['expiresAt'])
@Index(['lastUsedAt'])
@Index(['scopes'])
export class ApiKey extends BaseEntity {

  /**
   * 소유자 타입
   * 
   * @type {OwnerType}
   * @description API 키의 소유자 타입
   * @default OwnerType.USER
   */
  @Column({ 
    name: 'owner_type', 
    type: 'enum', 
    enum: OwnerType,
    default: OwnerType.USER 
  })
  ownerType: OwnerType;

  /**
   * 소유자 ID
   * 
   * @type {string | null}
   * @description API 키를 소유한 엔티티의 고유 식별자
   */
  @Column({ name: 'owner_id', type: 'uuid', nullable: true })
  ownerId: string | null;

  /**
   * 키 ID
   * 
   * @type {string}
   * @description API 키의 공개 식별자 (접두사)
   * @unique
   */
  @Column({ name: 'key_id', type: 'text', unique: true })
  keyId: string;

  /**
   * 키 시크릿 해시
   * 
   * @type {string}
   * @description API 키의 비밀 부분의 암호화된 해시값
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'key_secret_hash', type: 'text' })
  keySecretHash: string;

  /**
   * 키 이름
   * 
   * @type {string | null}
   * @description API 키의 사용자 정의 이름
   */
  @Column({ name: 'name', type: 'text', nullable: true })
  name: string | null;

  /**
   * 스코프 목록
   * 
   * @type {string[]}
   * @description API 키가 가진 권한 스코프 목록
   * @default []
   * 
   * @example
   * ```typescript
   * scopes: ['read', 'write', 'admin']
   * // 또는 모든 권한
   * scopes: ['*']
   * ```
   */
  @Column({ name: 'scopes', type: 'text', array: true, default: [] })
  scopes: string[];

  /**
   * 활성화 상태
   * 
   * @type {boolean}
   * @description API 키가 활성화되어 있는지 여부
   * @default true
   */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  /**
   * 만료 시간
   * 
   * @type {Date | null}
   * @description API 키가 만료되는 시간 (null이면 무제한)
   */
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  /**
   * 마지막 사용 시간
   * 
   * @type {Date | null}
   * @description API 키를 마지막으로 사용한 시간
   */
  @Column({ name: 'last_used_at', type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  /**
   * 마지막 사용 IP
   * 
   * @type {string | null}
   * @description API 키를 마지막으로 사용한 IP 주소
   */
  @Column({ name: 'last_used_ip', type: 'inet', nullable: true })
  lastUsedIp: string | null;

  /**
   * 사용 횟수
   * 
   * @type {number}
   * @description API 키의 총 사용 횟수
   * @default 0
   */
  @Column({ name: 'usage_count', type: 'bigint', default: 0 })
  usageCount: number;

  /**
   * 시간당 사용량 제한
   * 
   * @type {number | null}
   * @description 시간당 최대 사용 가능 횟수 (null이면 제한 없음)
   */
  @Column({ name: 'rate_limit_per_hour', type: 'integer', nullable: true })
  rateLimitPerHour: number | null;

  // 헬퍼 메서드들
  /**
   * API 키 만료 여부 확인
   * 
   * @returns {boolean} 만료되었으면 true, 아니면 false
   */
  isExpired(): boolean {
    return this.expiresAt ? this.expiresAt < new Date() : false;
  }

  /**
   * API 키 활성화 및 미만료 여부 확인
   * 
   * @returns {boolean} 활성화되어 있고 만료되지 않았으면 true
   */
  isActiveAndNotExpired(): boolean {
    return this.isActive && !this.isExpired() && !this.deletedAt;
  }

  /**
   * 특정 스코프 권한 확인
   * 
   * @param scope 확인할 스코프
   * @returns {boolean} 해당 스코프 권한이 있으면 true
   */
  hasScope(scope: string): boolean {
    return this.scopes.includes(scope) || this.scopes.includes('*');
  }

  /**
   * 사용 횟수 증가 및 마지막 사용 시간 업데이트
   */
  incrementUsage(): void {
    this.usageCount += 1;
    this.lastUsedAt = new Date();
  }
}
