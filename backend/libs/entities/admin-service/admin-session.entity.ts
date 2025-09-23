import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Admin } from './admin.entity';

@Entity('admin_sessions')
export class AdminSession extends BaseEntity {
    @Column({ name: 'admin_id', type: 'uuid' })
  adminId: string;

  @Column({ name: 'session_token_hash', type: 'text' })
  sessionTokenHash: string;

  @Column({ name: 'refresh_token_hash', type: 'text', nullable: true })
  refreshTokenHash?: string;

    @Column({ name: 'last_seen_at', type: 'timestamptz' })
  lastSeenAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string | null;

  @Column({ name: 'user_agent_hash', type: 'text', nullable: true })
  userAgentHash?: string;

  @Column({ name: 'ip_address', type: 'inet', nullable: true })
  ipAddress: string | null;

  @Column({ name: 'country_code', type: 'varchar', length: 2, nullable: true })
  countryCode?: string;

  @Column({ name: 'city', type: 'varchar', length: 100, nullable: true })
  city?: string;

  @Column({ name: 'is_mobile', type: 'boolean', default: false })
  isMobile: boolean;

  @Column({ name: 'device_fingerprint', type: 'text', nullable: true })
  deviceFingerprint?: string;

      // Relations
  @ManyToOne(() => Admin, (admin) => admin.sessions)
  @JoinColumn({ name: 'admin_id' })
  admin: Admin;
}
