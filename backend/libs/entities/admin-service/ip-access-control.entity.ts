import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Admin } from './admin.entity';

export enum AccessType {
  WHITELIST = 'whitelist',
  BLACKLIST = 'blacklist',
}

@Entity('ip_access_control')
export class IpAccessControl {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'inet' })
  ipAddress: string;

  @Column({ type: 'cidr', nullable: true })
  ipRange?: string; // IP 범위 지원

  @Column({ 
    type: 'varchar', 
    length: 20,
    enum: AccessType
  })
  accessType: AccessType;

  @Column({ type: 'text', nullable: true })
  reason?: string;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt?: Date;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true })
  createdById?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt?: Date;

  // Relations
  @ManyToOne(() => Admin, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy?: Admin;
}
