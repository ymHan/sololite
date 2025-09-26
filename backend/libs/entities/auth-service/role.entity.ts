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
