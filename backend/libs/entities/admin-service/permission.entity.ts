import {
  Entity,
  Column,
  ManyToMany,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Role } from './role.entity';
import { Admin } from './admin.entity';

@Entity('permissions', { schema: 'admin' })
export class Permission extends BaseEntity {
    @Column({ type: 'varchar', length: 128, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  category?: string;

  @Column({ name: 'is_system_permission', type: 'boolean', default: false })
  isSystemPermission: boolean;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdById?: string;

        // Relations
  @ManyToMany(() => Role, (role) => role.permissions)
  roles: Role[];

  @ManyToOne(() => Admin, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy?: Admin;
}
