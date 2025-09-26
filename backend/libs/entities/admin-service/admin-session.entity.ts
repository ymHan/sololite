import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Admin } from './admin.entity';

/**
 * 관리자 세션 엔티티
 * 
 * 관리자의 로그인 세션 정보를 관리하는 엔티티입니다.
 * 세션 토큰, 리프레시 토큰, 접속 정보 등을 저장하여
 * 보안과 사용자 경험을 향상시킵니다.
 * 
 * @Entity admin_sessions
 * @extends BaseEntity
 */
@Entity('admin_sessions', { schema: 'admin' })
export class AdminSession extends BaseEntity {
    /** 관리자 ID */
    @Column({ name: 'admin_id', type: 'uuid' })
  adminId: string;

  /** 세션 토큰 해시 */
  @Column({ name: 'session_token_hash', type: 'text' })
  sessionTokenHash: string;

  /** 리프레시 토큰 해시 */
  @Column({ name: 'refresh_token_hash', type: 'text', nullable: true })
  refreshTokenHash?: string;

    /** 마지막 접근 시간 */
    @Column({ name: 'last_seen_at', type: 'timestamptz' })
  lastSeenAt: Date;

  /** 만료 시간 */
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  /** 사용자 에이전트 */
  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string | null;

  /** 사용자 에이전트 해시 */
  @Column({ name: 'user_agent_hash', type: 'text', nullable: true })
  userAgentHash?: string;

  /** IP 주소 */
  @Column({ name: 'ip_address', type: 'inet', nullable: true })
  ipAddress: string | null;

  /** 국가 코드 */
  @Column({ name: 'country_code', type: 'varchar', length: 2, nullable: true })
  countryCode?: string;

  /** 도시 */
  @Column({ name: 'city', type: 'varchar', length: 100, nullable: true })
  city?: string;

  /** 모바일 여부 */
  @Column({ name: 'is_mobile', type: 'boolean', default: false })
  isMobile: boolean;

  /** 디바이스 지문 */
  @Column({ name: 'device_fingerprint', type: 'text', nullable: true })
  deviceFingerprint?: string;

      // Relations
  /** 관리자 정보 */
  @ManyToOne(() => Admin, (admin) => admin.sessions)
  @JoinColumn({ name: 'admin_id' })
  admin: Admin;
}
