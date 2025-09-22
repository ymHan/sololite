import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * 시스템 설정 엔티티
 * 
 * @description
 * - 전역 시스템 설정 관리
 * - 키-값 형태의 설정 저장
 * - 버전 관리 및 롤백 지원
 */
@Entity('system_configs')
@Index(['configKey'], { unique: true })
@Index(['category'])
export class SystemConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  configKey: string;

  @Column({ type: 'varchar', length: 50 })
  category: string; // 'SYSTEM', 'SECURITY', 'NOTIFICATION', 'INTEGRATION'

  @Column({ type: 'text' })
  configValue: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 50, default: 'string' })
  valueType: string; // 'string', 'number', 'boolean', 'json'

  @Column({ type: 'boolean', default: false })
  isEncrypted: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
