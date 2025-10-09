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
 * 사용자 세션 엔티티
 * 
 * 사용자의 로그인 세션 정보를 관리하는 엔티티입니다.
 * 세션 토큰, 리프레시 토큰, 접속 정보 등을 저장하여
 * 보안과 사용자 경험을 향상시킵니다.
 * 
 * @Entity user_sessions
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const session = new UserSession();
 * session.userId = 'user-123';
 * session.sessionTokenHash = 'hashed-token';
 * session.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
 * ```
 */
@Entity('user_sessions', { schema: 'auth' })
@Index(['userId'], { where: 'deletedAt IS NULL' })
@Index(['sessionTokenHash'], { where: 'deletedAt IS NULL' })
@Index(['expiresAt'], { where: 'deletedAt IS NULL' })
@Index(['lastAccessedAt'], { where: 'deletedAt IS NULL' })
export class UserSession extends BaseEntity {
    /**
     * 사용자 ID
     * 
     * @type {string}
     * @description 세션을 소유한 사용자의 고유 식별자
     */
    @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  /**
   * 세션 토큰 해시
   * 
   * @type {string}
   * @description 세션 토큰의 암호화된 해시값
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'session_token_hash', type: 'text' })
  sessionTokenHash: string;

  /**
   * 리프레시 토큰 해시
   * 
   * @type {string}
   * @description 세션 갱신을 위한 리프레시 토큰의 해시값
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'refresh_token_hash', type: 'text', nullable: true })
  refreshTokenHash: string;

  /**
   * IP 주소
   * 
   * @type {string}
   * @description 세션을 생성한 클라이언트의 IP 주소
   */
  @Column({ name: 'ip_address', type: 'inet', nullable: true })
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
   * 디바이스 지문
   * 
   * @type {string}
   * @description 디바이스를 식별하기 위한 고유 지문
   */
  @Column({ name: 'device_fingerprint', type: 'text', nullable: true })
  deviceFingerprint: string;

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
   * 모바일 여부
   * 
   * @type {boolean}
   * @description 모바일 디바이스에서의 접속인지 여부
   * @default false
   */
  @Column({ name: 'is_mobile', type: 'boolean', default: false })
  isMobile: boolean;

  /**
   * 만료 시간
   * 
   * @type {Date}
   * @description 세션이 만료되는 시간
   */
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  /**
   * 마지막 접근 시간
   * 
   * @type {Date}
   * @description 세션을 마지막으로 사용한 시간
   * @default 현재 시간
   */
  @Column({ name: 'last_accessed_at', type: 'timestamptz', default: () => 'now()' })
  lastAccessedAt: Date;

        // Relations
  /**
   * 사용자 정보
   * 
   * @type {User}
   * @description 이 세션을 소유한 사용자 정보
   */
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

/**
 * 하위 호환성을 위한 별칭
 * 
 * @deprecated UserSession 클래스를 직접 사용하세요
 */
export const UserSessionEntity = UserSession;
