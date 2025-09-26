import {
  Entity,
  PrimaryColumn,
  Column
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 취소된 토큰 엔티티
 * 
 * JWT 토큰이 취소되었을 때 해당 토큰의 정보를 저장하는 엔티티입니다.
 * 토큰의 JTI(JWT ID)를 기본키로 사용하여 중복을 방지하고,
 * 토큰이 만료될 때까지 취소 상태를 유지합니다.
 * 
 * @Entity revoked_tokens
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const revokedToken = new RevokedToken();
 * revokedToken.jti = 'jwt-id-123';
 * revokedToken.subjectId = 'user-123';
 * revokedToken.reason = 'user_logout';
 * revokedToken.revokedAt = new Date();
 * revokedToken.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
 * ```
 */
@Entity('revoked_tokens', { schema: 'security' })
export class RevokedToken extends BaseEntity {
  /**
   * JWT ID
   * 
   * @type {string}
   * @description JWT 토큰의 고유 식별자 (JTI)
   * @primary
   */
  @PrimaryColumn({ type: 'text' })
  jti: string;

  /**
   * 주체 ID
   * 
   * @type {string | null}
   * @description 토큰의 주체가 되는 사용자 또는 엔티티의 ID
   */
  @Column({ name: 'subject_id', type: 'uuid', nullable: true })
  subjectId: string | null;

  /**
   * 취소 사유
   * 
   * @type {string | null}
   * @description 토큰이 취소된 이유 (예: 'user_logout', 'security_breach', 'admin_revoke')
   */
  @Column({ type: 'text', nullable: true })
  reason: string | null;

  /**
   * 취소 시간
   * 
   * @type {Date}
   * @description 토큰이 취소된 시간
   */
  @Column({ name: 'revoked_at', type: 'timestamptz' })
  revokedAt: Date;

  /**
   * 만료 시간
   * 
   * @type {Date | null}
   * @description 토큰이 만료되는 시간 (null이면 토큰이 영구적으로 유효)
   */
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

    }
