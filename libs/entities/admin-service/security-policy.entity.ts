import {
  Entity, Column, ManyToOne, JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Admin } from './admin.entity';

/**
 * 관리자 보안 정책 엔티티
 * 
 * 관리자 시스템의 보안 정책을 정의하고 관리하는 엔티티입니다.
 * 각 정책 타입별로 설정을 JSON 형태로 저장하며,
 * 활성화/비활성화 상태를 관리합니다.
 * 
 * @Entity security_policies
 * @extends BaseEntity
 */
@Entity('security_policies', { schema: 'admin' })
export class SecurityPolicy extends BaseEntity {
    /** 정책 이름 */
    @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  /** 정책 설명 */
  @Column({ type: 'text', nullable: true })
  description?: string;

  /** 정책 타입 */
  @Column({ name: 'policy_type', type: 'varchar', length: 64 })
  policyType: string;

  /** 정책 설정 (JSON) */
  @Column({ type: 'jsonb', default: '{}' })
  config: Record<string, any>;

  /** 활성화 상태 */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  /** 생성자 ID */
  @Column({ name: 'created_by_id', type: 'uuid', nullable: true })
  createdById?: string;

  // Relations
  /** 생성자 정보 */
  @ManyToOne(() => Admin, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy?: Admin;
}
