import { Entity, Column, ManyToMany, JoinTable, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Permission } from './permission.entity';

/**
 * 관리자 역할 엔티티
 *
 * 관리자 시스템의 역할 기반 접근 제어를 위한 엔티티입니다.
 * 권한과 관리자를 다대다 관계로 연결하며,
 * 시스템 역할과 우선순위를 관리합니다.
 *
 * @Entity roles
 * @extends BaseEntity
 */
@Entity('roles', { schema: 'admin' })
export class Role extends BaseEntity {
  /** 역할 코드 */
  @Column({ type: 'varchar', length: 64, unique: true })
  code: string;

  /** 역할 이름 */
  @Column({ type: 'varchar', length: 100 })
  name: string;

  /** 역할 설명 */
  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** 시스템 역할 여부 */
  @Column({ name: 'is_system_role', type: 'boolean', default: false })
  isSystemRole: boolean;

  /** 우선순위 */
  @Column({ type: 'int', default: 0 })
  priority: number;

  /** 생성자 ID */
  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdById?: string;

  // Relations
  /** 권한 목록 */
  @ManyToMany(() => Permission)
  @JoinTable({
    name: 'role_permissions',
    schema: 'admin',
    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions: Permission[];

  /** 관리자 목록 */
  @ManyToMany('Admin', (admin: unknown) => (admin as { roles: unknown }).roles, { lazy: true })
  admins: unknown[];

  /** 생성자 정보 */
  @ManyToOne('Admin', { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy?: unknown;
}
