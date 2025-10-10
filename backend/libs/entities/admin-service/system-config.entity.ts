import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 시스템 설정 엔티티
 * 
 * @description
 * - 전역 시스템 설정 관리
 * - 키-값 형태의 설정 저장
 * - 버전 관리 및 롤백 지원
 */
@Entity('system_configs', { schema: 'system' })
@Index(['configKey'], { unique: true })
@Index(['category'])
export class SystemConfig extends BaseEntity {
    @Column({ name: 'config_key', type: 'varchar', length: 100, unique: true })
  configKey: string;

  @Column({ type: 'varchar', length: 50 })
  category: string; // 'SYSTEM', 'SECURITY', 'NOTIFICATION', 'INTEGRATION'

  @Column({ name: 'config_value', type: 'text' })
  configValue: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ name: 'value_type', type: 'varchar', length: 50, default: 'string' })
  valueType: string; // 'string', 'number', 'boolean', 'json'

  @Column({ name: 'is_encrypted', type: 'boolean', default: false })
  isEncrypted: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string;

    }
