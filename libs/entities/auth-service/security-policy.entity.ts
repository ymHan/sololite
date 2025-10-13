import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 보안 정책 타입을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum SecurityPolicyType {
  /** 비밀번호 정책 */
  PASSWORD = 'password',
  /** 로그인 정책 */
  LOGIN = 'login',
  /** API 정책 */
  API = 'api',
  /** 다단계 인증 정책 */
  MFA = 'mfa',
  /** 세션 정책 */
  SESSION = 'session',
}

/**
 * 보안 정책 엔티티
 * 
 * 시스템의 보안 정책을 정의하고 관리하는 엔티티입니다.
 * 각 정책 타입별로 설정을 JSON 형태로 저장하며,
 * 활성화/비활성화 상태를 관리합니다.
 * 
 * @Entity security_policies
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const policy = new SecurityPolicy();
 * policy.name = 'password-policy-2024';
 * policy.type = SecurityPolicyType.PASSWORD;
 * policy.config = { minLength: 8, requireSpecialChar: true };
 * ```
 */
@Entity('security_policies', { schema: 'security' })
@Index(['type'], { where: 'deletedAt IS NULL' })
@Index(['isActive'], { where: 'deletedAt IS NULL' })
export class SecurityPolicy extends BaseEntity {
    /**
     * 정책 이름
     * 
     * @type {string}
     * @description 보안 정책의 고유한 이름
     * @unique
     */
    @Column({ type: 'text', unique: true })
  name: string;

  /**
   * 정책 타입
   * 
   * @type {SecurityPolicyType}
   * @description 보안 정책의 타입 (비밀번호, 로그인, API 등)
   */
  @Column({ 
    type: 'enum',
    enum: SecurityPolicyType,
  })
  type: SecurityPolicyType;

  /**
   * 정책 설정
   * 
   * @type {Record<string, any>}
   * @description 정책별 상세 설정을 JSON 형태로 저장
   * 
   * @example
   * ```typescript
   * // 비밀번호 정책 예시
   * config: {
   *   minLength: 8,
   *   requireSpecialChar: true,
   *   maxAge: 90 // 일
   * }
   * 
   * // 로그인 정책 예시
   * config: {
   *   maxAttempts: 5,
   *   lockoutDuration: 30 // 분
   * }
   * ```
   */
  @Column({ type: 'jsonb' })
  config: Record<string, any>;

  /**
   * 활성화 상태
   * 
   * @type {boolean}
   * @description 정책이 현재 활성화되어 있는지 여부
   * @default true
   */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  /**
   * 생성자 ID
   * 
   * @type {string}
   * @description 정책을 생성한 사용자의 고유 식별자
   */
  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string;

      }
