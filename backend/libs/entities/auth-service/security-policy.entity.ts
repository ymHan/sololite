import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

export enum SecurityPolicyType {
  PASSWORD = 'password',
  LOGIN = 'login',
  API = 'api',
  MFA = 'mfa',
  SESSION = 'session',
}

@Entity('security_policies')
@Index(['type'], { where: 'deletedAt IS NULL' })
@Index(['isActive'], { where: 'deletedAt IS NULL' })
export class SecurityPolicy extends BaseEntity {
    @Column({ type: 'text', unique: true })
  name: string;

  @Column({ 
    type: 'enum',
    enum: SecurityPolicyType,
  })
  type: SecurityPolicyType;

  @Column({ type: 'jsonb' })
  config: Record<string, any>;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

      }
