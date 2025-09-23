import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { User } from './user.entity';

@Entity('user_sessions')
@Index(['userId'], { where: 'deletedAt IS NULL' })
@Index(['sessionTokenHash'], { where: 'deletedAt IS NULL' })
@Index(['expiresAt'], { where: 'deletedAt IS NULL' })
@Index(['lastAccessedAt'], { where: 'deletedAt IS NULL' })
export class UserSession extends BaseEntity {
    @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'text' })
  sessionTokenHash: string;

  @Column({ type: 'text', nullable: true })
  refreshTokenHash: string;

  @Column({ type: 'inet', nullable: true })
  ipAddress: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'text', nullable: true })
  deviceFingerprint: string;

  @Column({ type: 'char', length: 2, nullable: true })
  countryCode: string;

  @Column({ type: 'text', nullable: true })
  city: string;

  @Column({ type: 'boolean', default: false })
  isMobile: boolean;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  lastAccessedAt: Date;

        // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

// Alias for backward compatibility
export const UserSessionEntity = UserSession;
