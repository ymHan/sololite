import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinColumn,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 관리자 상태를 나타내는 열거형
 * 
 * @enum {string}
 */
export enum AdminStatus {
  /** 대기 중 */
  PENDING = 'pending',
  /** 활성 */
  ACTIVE = 'active',
  /** 비활성 */
  INACTIVE = 'inactive',
  /** 잠김 */
  LOCKED = 'locked',
  /** 정지됨 */
  SUSPENDED = 'suspended',
}

/**
 * 관리자 엔티티
 * 
 * 시스템 관리자 계정 정보를 관리하는 엔티티입니다.
 * 이메일, 비밀번호, MFA, 로그인 시도 등을 포함하며,
 * 계정 상태와 보안 설정을 추적합니다.
 * 
 * @Entity admins
 * @extends BaseEntity
 */
@Entity('admins', { schema: 'admin' })
@Index(['email'], { where: 'deletedAt IS NULL' })
@Index(['status'], { where: 'deletedAt IS NULL' })
@Index(['lastLoginAt'], { where: 'deletedAt IS NULL' })
export class Admin extends BaseEntity {
    /** 이메일 주소 */
    @Column({ type: 'citext', unique: true })
  email: string;

  /** 표시명 */
  @Column({ type: 'varchar', length: 100 })
  displayName: string;

  /** 상태 */
  @Column({
    type: 'enum',
    enum: AdminStatus,
    default: AdminStatus.PENDING,
  })
  status: AdminStatus;

  /** 비밀번호 해시 */
  @Column({ type: 'text' })
  passwordHash: string;

  /** 비밀번호 알고리즘 */
  @Column({ type: 'varchar', length: 32, default: 'bcrypt' })
  passwordAlgo: string;

  /** 비밀번호 업데이트 시간 */
  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  passwordUpdatedAt: Date;

  /** 비밀번호 만료 시간 */
  @Column({ type: 'timestamptz', nullable: true })
  passwordExpiresAt: Date;

  /** 마지막 로그인 시간 */
  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt: Date;

  /** 마지막 로그인 IP */
  @Column({ type: 'inet', nullable: true })
  lastLoginIp: string;

  /** MFA 시크릿 */
  @Column({ type: 'text', nullable: true })
  mfaSecret: string;

  /** MFA 활성화 여부 */
  @Column({ type: 'boolean', default: false })
  mfaEnabled: boolean;

  /** 실패한 로그인 시도 횟수 */
  @Column({ type: 'int', default: 0 })
  failedLoginAttempts: number;

  /** 계정 잠금 해제 시간 */
  @Column({ type: 'timestamptz', nullable: true })
  lockedUntil: Date;

  /** 슈퍼 관리자 여부 */
  @Column({ type: 'boolean', default: false })
  isSuperAdmin: boolean;

  /** 생성자 ID */
  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  /** 승인자 ID */
  @Column({ type: 'uuid', nullable: true })
  approvedBy: string;

  /** 승인 시간 */
  @Column({ type: 'timestamptz', nullable: true })
  approvedAt: Date;

        // Relations
  /** 세션 목록 */
  @OneToMany('AdminSession', 'admin')
  sessions: any[];

  /** API 키 목록 */
  @OneToMany('AdminApiKey', 'admin')
  apiKeys: any[];

  /** 로그인 시도 목록 */
  @OneToMany('AdminLoginAttempt', 'admin')
  loginAttempts: any[];

  /** 역할 목록 */
  @ManyToMany('Role', 'admins')
  roles: any[];

  /** 생성자 정보 */
  @ManyToOne(() => Admin, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdBy' })
  creator: Admin;

  /** 승인자 정보 */
  @ManyToOne(() => Admin, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'approvedBy' })
  approver: Admin;
}