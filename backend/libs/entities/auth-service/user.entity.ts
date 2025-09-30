import {
  Entity,
  Column,
  OneToMany,
  ManyToMany,
  JoinTable,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 사용자 상태를 나타내는 열거형
 * 
 * @enum {string}
 */
export enum UserStatus {
  /** 활성 상태 - 정상적으로 로그인 가능 */
  ACTIVE = 'active',
  /** 비활성 상태 - 로그인 불가 */
  INACTIVE = 'inactive',
  /** 잠금 상태 - 일시적으로 로그인 불가 */
  LOCKED = 'locked',
  /** 정지 상태 - 관리자에 의해 정지됨 */
  SUSPENDED = 'suspended',
  /** 대기 상태 - 이메일 인증 등 대기 중 */
  PENDING = 'pending',
}

/**
 * 사용자 엔티티
 * 
 * 시스템의 사용자 정보를 관리하는 핵심 엔티티입니다.
 * 인증, 권한 관리, 보안 정책 등의 기능을 제공합니다.
 * 
 * @Entity users
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const user = new User();
 * user.email = 'user@example.com';
 * user.status = UserStatus.ACTIVE;
 * ```
 */
@Entity('users', { schema: 'auth' })
@Index(['partner_id'], { where: 'deletedAt IS NULL' })
@Index(['status'], { where: 'deletedAt IS NULL' })
@Index(['email'], { where: 'deletedAt IS NULL' })
@Index(['last_login_at'], { where: 'deletedAt IS NULL' })
@Index(['locked_until'], { where: 'locked_until IS NOT NULL AND deletedAt IS NULL' })
@Index(['password_expires_at'], { where: 'password_expires_at IS NOT NULL AND deletedAt IS NULL' })
export class User extends BaseEntity {
  /**
   * 파트너 ID
   * 
   * @type {string}
   * @description 사용자가 속한 파트너 조직의 고유 식별자
   */
  @Column({ name: 'partner_id', type: 'uuid', nullable: true })
  partnerId: string;

  /**
   * 이메일 주소
   * 
   * @type {string}
   * @description 사용자의 고유한 이메일 주소 (대소문자 구분 없음)
   * @unique
   */
  @Column({ type: 'citext', unique: true })
  email: string;

  /**
   * 전화번호
   * 
   * @type {string}
   * @description 사용자의 연락처 전화번호 (선택사항)
   */
  @Column({ type: 'text', nullable: true })
  phone: string;

  /**
   * 비밀번호 해시
   * 
   * @type {string}
   * @description 사용자 비밀번호의 암호화된 해시값
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'password_hash', type: 'text', nullable: true })
  passwordHash: string;

  /**
   * 비밀번호 암호화 알고리즘
   * 
   * @type {string}
   * @description 비밀번호 해시에 사용된 알고리즘 (기본값: bcrypt)
   * @default 'bcrypt'
   */
  @Column({ name: 'password_algo', type: 'text', default: 'bcrypt' })
  passwordAlgo: string;

  /**
   * MFA 시크릿 키
   * 
   * @type {string}
   * @description 다단계 인증을 위한 시크릿 키 (TOTP 등)
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'mfa_secret', type: 'text', nullable: true })
  mfaSecret: string;

  /**
   * MFA 활성화 여부
   * 
   * @type {boolean}
   * @description 다단계 인증이 활성화되어 있는지 여부
   * @default false
   */
  @Column({ name: 'mfa_enabled', type: 'boolean', default: false })
  mfaEnabled: boolean;

  /**
   * 사용자 상태
   * 
   * @type {UserStatus}
   * @description 사용자의 현재 상태 (활성, 비활성, 잠금 등)
   * @default UserStatus.ACTIVE
   */
  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  /**
   * 표시 이름
   * 
   * @type {string}
   * @description 사용자에게 표시되는 이름 (닉네임 등)
   */
  @Column({ name: 'display_name', type: 'text', nullable: true })
  displayName: string;

  /**
   * 시스템 사용자 여부
   * 
   * @type {boolean}
   * @description 시스템 내부에서 사용하는 특별한 사용자인지 여부
   * @default false
   */
  @Column({ name: 'is_system', type: 'boolean', default: false })
  isSystem: boolean;

  /**
   * 로그인 실패 횟수
   * 
   * @type {number}
   * @description 연속으로 로그인에 실패한 횟수
   * @default 0
   */
  @Column({ name: 'failed_login_attempts', type: 'int', default: 0 })
  failedLoginAttempts: number;

  /**
   * 계정 잠금 해제 시간
   * 
   * @type {Date}
   * @description 계정이 잠금 해제되는 시간 (잠금 상태일 때만 사용)
   */
  @Column({ name: 'locked_until', type: 'timestamptz', nullable: true })
  lockedUntil: Date;

  /**
   * 비밀번호 변경 시간
   * 
   * @type {Date}
   * @description 비밀번호가 마지막으로 변경된 시간
   */
  @Column({ name: 'password_changed_at', type: 'timestamptz', nullable: true })
  passwordChangedAt: Date;

  /**
   * 비밀번호 만료 시간
   * 
   * @type {Date}
   * @description 비밀번호가 만료되는 시간 (보안 정책에 따라 설정)
   */
  @Column({ name: 'password_expires_at', type: 'timestamptz', nullable: true })
  passwordExpiresAt: Date;

  /**
   * 마지막 로그인 시간
   * 
   * @type {Date}
   * @description 사용자가 마지막으로 로그인한 시간
   */
  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt: Date;

  /**
   * 마지막 로그인 IP 주소
   * 
   * @type {string}
   * @description 사용자가 마지막으로 로그인한 IP 주소
   */
  @Column({ name: 'last_login_ip', type: 'inet', nullable: true })
  lastLoginIp: string;

        // Relations - Forward references to avoid circular dependencies
  /**
   * 사용자 역할 목록
   * 
   * @type {any[]}
   * @description 사용자가 가진 역할들의 목록 (다대다 관계)
   */
  @ManyToMany('Role', 'users')
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  roles: any[];

  /**
   * 사용자-역할 연결 테이블
   * 
   * @type {any[]}
   * @description 사용자와 역할 간의 연결 정보
   */
  @OneToMany('UserRole', 'user')
  userRoles: any[];

  /**
   * 사용자 세션 목록
   * 
   * @type {any[]}
   * @description 사용자의 활성 세션들
   */
  @OneToMany('UserSession', 'user')
  sessions: any[];

  /**
   * 로그인 시도 기록
   * 
   * @type {any[]}
   * @description 사용자의 로그인 시도 이력
   */
  @OneToMany('LoginAttempt', 'user')
  loginAttempts: any[];

  /**
   * API 키 목록
   * 
   * @type {any[]}
   * @description 사용자가 생성한 API 키들
   */
  @OneToMany('ApiKey', 'user')
  apiKeys: any[];

  /**
   * 감사 로그 목록
   * 
   * @type {any[]}
   * @description 사용자와 관련된 모든 감사 로그
   */
  @OneToMany('AuditLog', 'user')
  auditLogs: any[];
}

/**
 * 하위 호환성을 위한 별칭
 * 
 * @deprecated User 클래스를 직접 사용하세요
 */
export const UserEntity = User;