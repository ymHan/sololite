import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { PartnerSetting } from './partner-setting.entity';
import { PartnerPermission } from './partner-permission.entity';
import { PartnerUsage } from './partner-usage.entity';
import { PartnerAuditLog } from './partner-audit-log.entity';

@Entity('partners')
@Index(['apiKey'])
@Index(['isActive'])
export class Partner {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'char', length: 64, unique: true, name: 'api_key' })
  apiKey: string;

  @Column({ type: 'timestamptz', nullable: true, name: 'api_key_expires_at' })
  apiKeyExpiresAt: Date;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true, name: 'created_by' })
  createdBy: string;

  @Column({ type: 'uuid', nullable: true, name: 'updated_by' })
  updatedBy: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  // 관계 정의
  @OneToMany('PartnerSetting', 'partner', {
    cascade: true,
    eager: false,
  })
  settings: PartnerSetting[];

  @OneToMany('PartnerPermission', 'partner', {
    cascade: true,
    eager: false,
  })
  permissions: PartnerPermission[];

  @OneToMany('PartnerUsage', 'partner', {
    cascade: true,
    eager: false,
  })
  usage: PartnerUsage[];

  @OneToMany('PartnerAuditLog', 'partner', {
    cascade: true,
    eager: false,
  })
  auditLogs: PartnerAuditLog[];
}