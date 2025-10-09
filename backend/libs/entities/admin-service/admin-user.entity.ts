import {
  Entity,
  Column,
  Index,
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 관리자 사용자 엔티티
 * 
 * @description
 * - 시스템 관리자 계정 관리
 * - 역할 기반 접근 제어 (RBAC)
 * - 감사 로그 추적
 */
@Entity('admin_users', { schema: 'admin' })
@Index(['email'], { unique: true })
@Index(['username'], { unique: true })
@Index(['role'])
@Index(['isActive'])
export class AdminUser extends BaseEntity {

  @Column({ type: 'varchar', length: 100, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName: string;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName: string;

  @Column({ 
    type: 'enum', 
    enum: ['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'VIEWER'],
    default: 'VIEWER'
  })
  role: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt: Date;

  @Column({ name: 'last_login_ip', type: 'varchar', length: 45, nullable: true })
  lastLoginIp: string;

  @Column({ type: 'jsonb', nullable: true })
  permissions: any; // JSON 형태로 세부 권한 저장

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string;
}
