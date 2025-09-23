import {
  Entity,
  Column,
  ManyToMany,
  JoinTable
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Permission } from './permission.entity';

@Entity('roles')
export class Role extends BaseEntity {
    @Column({ type: 'text', unique: true })
  code: string;

  @Column({ type: 'text' })
  name: string;

        // Relations
  @ManyToMany(() => Permission)
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions: Permission[];

  @ManyToMany('User', 'roles')
  users: any[];
}
