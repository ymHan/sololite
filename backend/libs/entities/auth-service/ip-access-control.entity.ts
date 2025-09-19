import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

export enum IpAccessControlType {
  WHITELIST = 'whitelist',
  BLACKLIST = 'blacklist',
}

@Entity('ip_access_control')
@Index(['ipAddress'], { where: 'deleted_at IS NULL' })
@Index(['ipRange'], { where: 'deleted_at IS NULL' })
export class IpAccessControl {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
