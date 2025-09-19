import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

export enum SecurityPolicyType {
  PASSWORD = 'password',
  LOGIN = 'login',
  API = 'api',
  MFA = 'mfa',
  SESSION = 'session',
}

@Entity('security_policies')
@Index(['type'], { where: 'deleted_at IS NULL' })
@Index(['isActive'], { where: 'deleted_at IS NULL' })
export class SecurityPolicy {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
