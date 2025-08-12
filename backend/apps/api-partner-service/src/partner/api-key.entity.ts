import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne } from 'typeorm';
import { Partner } from './partner.entity';

export enum ApiKeyStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked',
  EXPIRED = 'expired',
  DELETED = 'deleted',
}

@Entity('api_key')
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Partner, { onDelete: 'CASCADE' })
  partner: Partner;

  @Column({ type: 'uuid' })
  partnerId: string;

  @Column({ length: 64, unique: true })
  apiKey: string;

  @Column({ length: 255 })
  apiSecretHash: string;

  @Column({ length: 20, default: 'bcrypt' })
  hashAlgo: string;

  @Column({
    type: 'enum',
    enum: ApiKeyStatus,
    default: ApiKeyStatus.ACTIVE,
  })
  status: ApiKeyStatus;

  @Column({ type: 'text', array: true, nullable: true })
  allowedIps: string[];

  @Column({ type: 'text', array: true, nullable: true })
  allowedDomains: string[];

  @Column({ type: 'bigint', default: 0 })
  usageCount: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  issuedFrom: string;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  expiredAt: Date;
}
