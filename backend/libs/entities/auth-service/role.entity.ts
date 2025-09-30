import {
  Entity,
  Column,
  ManyToMany,
  JoinTable
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Permission } from './permission.entity';

/**
 * 역할 엔티티
 * 
 * 사용자에게 부여할 수 있는 역할을 정의하는 엔티티입니다.
 * 역할은 여러 권한을 포함할 수 있으며, 사용자는 여러 역할을 가질 수 있습니다.
 * 
 * @Entity roles
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const role = new Role();
 * role.code = 'ADMIN';
 * role.name = '관리자';
 * ```
 */
@Entity('roles', { schema: 'auth' })
export class Role extends BaseEntity {
    /**
     * 역할 코드
     * 
     * @type {string}
     * @description 역할을 식별하는 고유한 코드 (예: 'ADMIN', 'USER', 'VIEWER')
     * @unique
     */
    @Column({ type: 'text', unique: true })
  code: string;

  /**
   * 역할 이름
   * 
   * @type {string}
   * @description 사용자에게 표시되는 역할의 이름 (예: '관리자', '사용자', '뷰어')
   */
  @Column({ type: 'text' })
  name: string;

  /**
   * 역할 설명
   * 
   * @type {string | null}
   * @description 역할에 대한 상세 설명
   */
  @Column({ type: 'text', nullable: true })
  description: string | null;

  /**
   * 시스템 역할 여부
   * 
   * @type {boolean}
   * @description 시스템에서 기본 제공하는 역할인지 여부
   * @default false
   */
  @Column({ name: 'is_system_role', type: 'boolean', default: false })
  isSystemRole: boolean;

  /**
   * 우선순위
   * 
   * @type {number}
   * @description 역할의 우선순위 (높을수록 우선순위 높음)
   * @default 0
   */
  @Column({ type: 'int', default: 0 })
  priority: number;

  /**
   * 생성자 ID
   * 
   * @type {string | null}
   * @description 역할을 생성한 사용자의 ID
   */
  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

        // Relations
  /**
   * 권한 목록
   * 
   * @type {Permission[]}
   * @description 이 역할이 가진 권한들의 목록 (다대다 관계)
   */
  @ManyToMany(() => Permission)
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions: Permission[];

  /**
   * 이 역할을 가진 사용자 목록
   * 
   * @type {any[]}
   * @description 이 역할이 부여된 사용자들의 목록 (다대다 관계)
   */
  @ManyToMany('User', 'roles')
  users: any[];
}
