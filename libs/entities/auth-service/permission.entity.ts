import {
  Entity,
  Column,
  ManyToMany
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Role } from './role.entity';

/**
 * 권한 엔티티
 * 
 * 시스템의 세부 권한을 정의하는 엔티티입니다.
 * 역할(Role)과 다대다 관계를 가지며, 사용자는 역할을 통해
 * 권한을 상속받습니다.
 * 
 * @Entity permissions
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const permission = new Permission();
 * permission.code = 'user.create';
 * permission.name = '사용자 생성';
 * ```
 */
@Entity('permissions', { schema: 'auth' })
export class Permission extends BaseEntity {
    /**
     * 권한 코드
     * 
     * @type {string}
     * @description 권한을 식별하는 고유한 코드 (예: 'user.create', 'camera.read')
     * @unique
     */
    @Column({ type: 'text', unique: true })
  code: string;

  /**
   * 권한 이름
   * 
   * @type {string}
   * @description 사용자에게 표시되는 권한의 이름
   */
  @Column({ type: 'text' })
  name: string;

  /**
   * 권한 설명
   * 
   * @type {string | null}
   * @description 권한에 대한 상세 설명
   */
  @Column({ type: 'text', nullable: true })
  description: string | null;

  /**
   * 권한 카테고리
   * 
   * @type {string}
   * @description 권한의 카테고리 (예: 'user', 'camera', 'system')
   */
  @Column({ type: 'text' })
  category: string;

  /**
   * 시스템 권한 여부
   * 
   * @type {boolean}
   * @description 시스템에서 기본 제공하는 권한인지 여부
   * @default false
   */
  @Column({ name: 'is_system_permission', type: 'boolean', default: false })
  isSystemPermission: boolean;

  /**
   * 생성자 ID
   * 
   * @type {string | null}
   * @description 권한을 생성한 사용자의 ID
   */
  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

        // Relations
  /**
   * 이 권한을 가진 역할 목록
   * 
   * @type {Role[]}
   * @description 이 권한이 부여된 역할들의 목록 (다대다 관계)
   */
  @ManyToMany(() => Role, (role) => role.permissions)
  roles: Role[];
}
