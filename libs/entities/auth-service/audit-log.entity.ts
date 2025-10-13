import {
  Entity,
  Column
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 감사 로그 엔티티
 * 
 * 시스템의 모든 중요한 작업을 기록하는 감사 로그 엔티티입니다.
 * 누가, 언제, 무엇을 했는지 추적하여 보안과 컴플라이언스를 보장합니다.
 * 
 * @Entity audit_logs
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const auditLog = new AuditLog();
 * auditLog.actorType = 'user';
 * auditLog.actorId = 'user-123';
 * auditLog.action = 'user.login';
 * auditLog.targetType = 'user';
 * auditLog.targetId = 'user-123';
 * ```
 */
@Entity('audit_logs', { schema: 'audit' })
export class AuditLog extends BaseEntity {

  /**
   * 행위자 타입
   * 
   * @type {string}
   * @description 작업을 수행한 주체의 타입 (예: 'user', 'system', 'api')
   */
  @Column({ name: 'actor_type', type: 'text' })
  actorType: string;

  /**
   * 행위자 ID
   * 
   * @type {string | null}
   * @description 작업을 수행한 주체의 고유 식별자
   */
  @Column({ name: 'actor_id', type: 'text', nullable: true })
  actorId: string | null;

  /**
   * 작업 유형
   * 
   * @type {string}
   * @description 수행된 작업의 유형 (예: 'user.login', 'data.create', 'system.config')
   */
  @Column({ type: 'text' })
  action: string;

  /**
   * 대상 타입
   * 
   * @type {string | null}
   * @description 작업의 대상이 되는 엔티티의 타입 (예: 'user', 'camera', 'data')
   */
  @Column({ name: 'target_type', type: 'text', nullable: true })
  targetType: string | null;

  /**
   * 대상 ID
   * 
   * @type {string | null}
   * @description 작업의 대상이 되는 엔티티의 고유 식별자
   */
  @Column({ name: 'target_id', type: 'text', nullable: true })
  targetId: string | null;

  /**
   * 메타데이터
   * 
   * @type {Record<string, any> | null}
   * @description 작업과 관련된 추가 정보를 JSON 형태로 저장
   * 
   * @example
   * ```typescript
   * meta: {
   *   ipAddress: '192.168.1.1',
   *   userAgent: 'Mozilla/5.0...',
   *   changes: { field: 'oldValue -> newValue' }
   * }
   * ```
   */
  @Column({ type: 'jsonb', nullable: true })
  meta: Record<string, any> | null;

      }
