import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Admin } from './admin.entity';

/**
 * 로그인 결과를 나타내는 열거형
 * 
 * @enum {string}
 */
export enum LoginResult {
  /** 성공 */
  SUCCESS = 'success',
  /** 잘못된 자격 증명 */
  INVALID_CREDENTIALS = 'invalid_credentials',
  /** 계정 잠김 */
  ACCOUNT_LOCKED = 'account_locked',
  /** 계정 정지 */
  ACCOUNT_SUSPENDED = 'account_suspended',
  /** MFA 필요 */
  MFA_REQUIRED = 'mfa_required',
  /** MFA 무효 */
  MFA_INVALID = 'mfa_invalid',
  /** 속도 제한 */
  RATE_LIMITED = 'rate_limited',
  /** IP 차단 */
  IP_BLOCKED = 'ip_blocked',
  /** 세션 만료 */
  SESSION_EXPIRED = 'session_expired',
}

/**
 * 관리자 로그인 시도 엔티티
 * 
 * 관리자의 로그인 시도를 기록하고 분석하는 엔티티입니다.
 * 보안 모니터링, 브루트 포스 공격 방지, 위험도 평가 등을 위해
 * 상세한 접속 정보를 저장합니다.
 * 
 * @Entity admin_login_attempts
 * @extends BaseEntity
 */
@Entity('admin_login_attempts', { schema: 'security' })
export class AdminLoginAttempt extends BaseEntity {
    /** 관리자 ID */
    @Column({ name: 'admin_id', type: 'uuid', nullable: true })
  adminId: string | null;

  /** 이메일 주소 */
  @Column({ type: 'citext', nullable: true })
  email: string | null;

  /** 성공 여부 */
  @Column({ type: 'boolean' })
  success: boolean;

  /** 로그인 결과 */
  @Column({ type: 'enum', enum: LoginResult })
  result: LoginResult;

  /** IP 주소 */
  @Column({ name: 'ip_address', type: 'inet', nullable: true })
  ipAddress: string | null;

  /** 사용자 에이전트 */
  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string | null;

  /** 사용자 에이전트 해시 */
  @Column({ name: 'user_agent_hash', type: 'text', nullable: true })
  userAgentHash?: string;

  /** 국가 코드 */
  @Column({ name: 'country_code', type: 'varchar', length: 2, nullable: true })
  countryCode?: string;

  /** 도시 */
  @Column({ name: 'city', type: 'varchar', length: 100, nullable: true })
  city?: string;

  /** MFA 시도 여부 */
  @Column({ name: 'mfa_attempted', type: 'boolean', default: false })
  mfaAttempted: boolean;

  /** MFA 성공 여부 */
  @Column({ name: 'mfa_success', type: 'boolean', default: false })
  mfaSuccess: boolean;

  /** 오류 코드 */
  @Column({ name: 'error_code', type: 'varchar', length: 64, nullable: true })
  errorCode: string | null;

  /** 오류 메시지 */
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage?: string;

  /** 세션 ID */
  @Column({ name: 'session_id', type: 'uuid', nullable: true })
  sessionId?: string;

  /** 위험도 점수 */
  @Column({ name: 'risk_score', type: 'int', default: 0 })
  riskScore: number;

  /** 차단 여부 */
  @Column({ name: 'is_blocked', type: 'boolean', default: false })
  isBlocked: boolean;

        // Relations
  /** 관리자 정보 */
  @ManyToOne(() => Admin, (admin) => admin.loginAttempts, { nullable: true })
  @JoinColumn({ name: 'admin_id' })
  admin: Admin | null;
}
