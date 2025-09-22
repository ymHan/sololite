import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';

@Entity('login_attempts')
@Index(['userId'], { where: 'deleted_at IS NULL' })
@Index(['email'], { where: 'deleted_at IS NULL' })
@Index(['ipAddress'], { where: 'deleted_at IS NULL' })
@Index(['createdAt'], { where: 'deleted_at IS NULL' })
export class LoginAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  userId: string;

  @Column({ type: 'citext', nullable: true })
  email: string;

  @Column({ type: 'inet' })
  ipAddress: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'boolean' })
  success: boolean;

  @Column({ type: 'text', nullable: true })
  failureReason: string;

  @Column({ type: 'boolean', default: false })
  mfaAttempted: boolean;

  @Column({ type: 'boolean', nullable: true })
  mfaSuccess: boolean;

  @Column({ type: 'char', length: 2, nullable: true })
  countryCode: string;

  @Column({ type: 'text', nullable: true })
  city: string;

  @Column({ type: 'int', default: 0 })
  riskScore: number;

  @CreateDateColumn()
  createdAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

// Alias for backward compatibility
export const UserLoginAttemptEntity = LoginAttempt;
