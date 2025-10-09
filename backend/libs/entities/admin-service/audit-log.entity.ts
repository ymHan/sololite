import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 관리자 감사 로그 엔티티
 *
 * @description
 * - 모든 관리자 작업 추적
 * - 보안 및 컴플라이언스 지원
 * - 변경 이력 관리
 */
@Entity('admin_audit_logs', { schema: 'audit' })
@Index(['userId', 'action'])
@Index(['resourceType', 'resourceId'])
@Index(['createdAt'])
@Index(['ipAddress'])
export class AdminAuditLog extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'resource_type', type: 'varchar', length: 100 })
  username: string;

  @Column({ type: 'varchar', length: 100 })
  action: string; // 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT'

  @Column({ name: 'resource_type', type: 'varchar', length: 100 })
  resourceType: string; // 'USER', 'PARTNER', 'SYSTEM_CONFIG', 'AUDIT_LOG'

  @Column({ name: 'resource_id', type: 'uuid', nullable: true })
  resourceId: string;

  @Column({ name: 'old_values', type: 'text', nullable: true })
  oldValues: string; // JSON 형태

  @Column({ name: 'new_values', type: 'text', nullable: true })
  newValues: string; // JSON 형태

  @Column({ name: 'ip_address', type: 'varchar', length: 45 })
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string;

  @Column({ name: 'is_success', type: 'boolean', default: false })
  isSuccess: boolean;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;
}
