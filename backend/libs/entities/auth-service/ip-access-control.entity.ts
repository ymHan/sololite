import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

export enum IpAccessControlType {
  WHITELIST = 'whitelist',
  BLACKLIST = 'blacklist',
}

@Entity('ip_access_control')
@Index(['ipAddress'], { where: 'deletedAt IS NULL' })
@Index(['ipRange'], { where: 'deletedAt IS NULL' })
export class IpAccessControl extends BaseEntity {
    @Column({ type: 'text' })
  name: string;

  @Column({ type: 'inet', nullable: true })
  ipAddress: string;

  @Column({ type: 'inet', nullable: true })
  ipRange: string;

  @Column({ 
    type: 'enum',
    enum: IpAccessControlType,
  })
  type: IpAccessControlType;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

      }
