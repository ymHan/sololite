import {
  Entity,
  Column,
  ManyToMany
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Role } from './role.entity';

@Entity('permissions')
export class Permission extends BaseEntity {
    @Column({ type: 'text', unique: true })
  code: string;

  @Column({ type: 'text' })
  name: string;

        // Relations
  @ManyToMany(() => Role, (role) => role.permissions)
  roles: Role[];
}
