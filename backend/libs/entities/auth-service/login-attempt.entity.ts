import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { User } from './user.entity';

/**
 * 로그인 시도 엔티티
 * 
 * 사용자의 로그인 시도를 기록하고 분석하는 엔티티입니다.
 * 보안 모니터링, 브루트 포스 공격 방지, 위험도 평가 등을 위해
 * 상세한 접속 정보를 저장합니다.
 * 
 * @Entity login_attempts
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const attempt = new LoginAttempt();
 * attempt.email = 'user@example.com';
 * attempt.ipAddress = '192.168.1.1';
 * attempt.success = false;
 * attempt.failureReason = 'Invalid password';
 * ```
 */
@Entity('login_attempts', { schema: 'security' })
@Index(['userId'], { where: 'deletedAt IS NULL' })
@Index(['email'], { where: 'deletedAt IS NULL' })
@Index(['ipAddress'], { where: 'deletedAt IS NULL' })
@Index(['createdAt'], { where: 'deletedAt IS NULL' })
export class LoginAttempt extends BaseEntity {
    /**
     * 사용자 ID
     * 
     * @type {string}
     * @description 로그인을 시도한 사용자의 고유 식별자 (성공한 경우)
     */
    @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string;

  /**
   * 이메일 주소
   * 
   * @type {string}
   * @description 로그인 시도에 사용된 이메일 주소 (대소문자 구분 없음)
   */
  @Column({ type: 'citext', nullable: true })
  email: string;

  /**
   * IP 주소
   * 
   * @type {string}
   * @description 로그인 시도를 한 클라이언트의 IP 주소
   */
  @Column({ name: 'ip_address', type: 'inet' })
  ipAddress: string;

  /**
   * 사용자 에이전트
   * 
   * @type {string}
   * @description 클라이언트의 브라우저/앱 정보
   */
  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  /**
   * 로그인 성공 여부
   * 
   * @type {boolean}
   * @description 로그인 시도가 성공했는지 여부
   */
  @Column({ type: 'boolean' })
  success: boolean;

  /**
   * 실패 사유
   * 
   * @type {string}
   * @description 로그인 실패 시 실패 원인 (예: 'Invalid password', 'Account locked')
   */
  @Column({ name: 'failure_reason', type: 'text', nullable: true })
  failureReason: string;

  /**
   * MFA 시도 여부
   * 
   * @type {boolean}
   * @description 다단계 인증을 시도했는지 여부
   * @default false
   */
  @Column({ name: 'mfa_attempted', type: 'boolean', default: false })
  mfaAttempted: boolean;

  /**
   * MFA 성공 여부
   * 
   * @type {boolean}
   * @description 다단계 인증이 성공했는지 여부
   */
  @Column({ name: 'mfa_success', type: 'boolean', nullable: true })
  mfaSuccess: boolean;

  /**
   * 국가 코드
   * 
   * @type {string}
   * @description 접속한 위치의 국가 코드 (ISO 3166-1 alpha-2)
   */
  @Column({ name: 'country_code', type: 'char', length: 2, nullable: true })
  countryCode: string;

  /**
   * 도시
   * 
   * @type {string}
   * @description 접속한 위치의 도시명
   */
  @Column({ type: 'text', nullable: true })
  city: string;

  /**
   * 위험도 점수
   * 
   * @type {number}
   * @description 로그인 시도의 위험도를 나타내는 점수 (0-100)
   * @default 0
   */
  @Column({ name: 'risk_score', type: 'int', default: 0 })
  riskScore: number;

    // Relations
  /**
   * 사용자 정보
   * 
   * @type {User}
   * @description 로그인을 시도한 사용자 정보 (성공한 경우)
   */
  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

/**
 * 하위 호환성을 위한 별칭
 * 
 * @deprecated LoginAttempt 클래스를 직접 사용하세요
 */
export const UserLoginAttemptEntity = LoginAttempt;
