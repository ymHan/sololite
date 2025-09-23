import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

export enum OwnerType {
  USER = 'user',
  PARTNER = 'partner',
  SYSTEM = 'system',
  SERVICE = 'service',
}

@Entity('api_keys')
@Index(['ownerType', 'ownerId'])
@Index(['isActive'])
@Index(['expiresAt'])
@Index(['lastUsedAt'])
@Index(['scopes'])
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ 
    name: 'owner_type', 
    type: 'enum', 
    enum: OwnerType,
    default: OwnerType.USER 
  })
  ownerType: OwnerType;

  @Column({ name: 'owner_id', type: 'uuid', nullable: true })
  ownerId: string | null;

  @Column({ name: 'key_id', type: 'text', unique: true })
  keyId: string;

  @Column({ name: 'key_secret_hash', type: 'text' })
  keySecretHash: string;

  @Column({ name: 'name', type: 'text', nullable: true })
  name: string | null;

  @Column({ name: 'scopes', type: 'text', array: true, default: [] })
  scopes: string[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'last_used_at', type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @Column({ name: 'last_used_ip', type: 'inet', nullable: true })
  lastUsedIp: string | null;

  @Column({ name: 'usage_count', type: 'bigint', default: 0 })
  usageCount: number;

  @Column({ name: 'rate_limit_per_hour', type: 'integer', nullable: true })
  rateLimitPerHour: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // 헬퍼 메서드들
  isExpired(): boolean {
    return this.expiresAt ? this.expiresAt < new Date() : false;
  }

  isActiveAndNotExpired(): boolean {
    return this.isActive && !this.isExpired() && !this.deletedAt;
  }

  hasScope(scope: string): boolean {
    return this.scopes.includes(scope) || this.scopes.includes('*');
  }

  incrementUsage(): void {
    this.usageCount += 1;
    this.lastUsedAt = new Date();
  }
}
