import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Admin } from './admin.entity';

/**
 * 관리자 API 키 엔티티
 * 
 * 관리자의 API 접근을 위한 API 키를 관리하는 엔티티입니다.
 * 스코프 기반 권한 관리와 사용량 추적을 지원합니다.
 * 
 * @Entity admin_api_keys
 * @extends BaseEntity
 */
@Entity('admin_api_keys', { schema: 'security' })
export class AdminApiKey extends BaseEntity {
    /** 관리자 ID */
    @Column({ name: 'admin_id', type: 'uuid' })
  adminId: string;

  /** API 키 이름 */
  @Column({ type: 'varchar', length: 100 })
  name: string;

  /** API 키 해시 */
  @Column({ name: 'api_key_hash', type: 'text' })
  apiKeyHash: string;

  /** API 키 접두사 */
  @Column({ name: 'api_key_prefix', type: 'varchar', length: 10 })
  apiKeyPrefix: string;

  /** 스코프 목록 */
  @Column({ type: 'text', array: true, default: '{}' })
  scopes: string[];

  /** 만료 시간 */
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  /** 마지막 사용 시간 */
  @Column({ name: 'last_used_at', type: 'timestamptz', nullable: true })
  lastUsedAt?: Date;

  /** 마지막 사용 IP */
  @Column({ name: 'last_used_ip', type: 'inet', nullable: true })
  lastUsedIp?: string;

  /** 사용 횟수 */
  @Column({ name: 'usage_count', type: 'bigint', default: 0 })
  usageCount: number;

  /** 활성화 상태 */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

        // Relations
  /** 관리자 정보 */
  @ManyToOne(() => Admin, (admin) => admin.apiKeys)
  @JoinColumn({ name: 'admin_id' })
  admin: Admin;
}
