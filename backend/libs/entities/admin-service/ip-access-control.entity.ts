import {
  Entity, Column, ManyToOne, JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Admin } from './admin.entity';

/**
 * 접근 타입을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum AccessType {
  /** 화이트리스트 - 허용된 IP만 접근 가능 */
  WHITELIST = 'whitelist',
  /** 블랙리스트 - 차단된 IP는 접근 불가 */
  BLACKLIST = 'blacklist',
}

/**
 * IP 접근 제어 엔티티
 * 
 * 관리자 시스템의 IP 접근 제어를 위한 엔티티입니다.
 * 특정 IP 주소나 IP 범위에 대한 접근을 제어하며,
 * 화이트리스트와 블랙리스트 방식을 지원합니다.
 * 
 * @Entity ip_access_control
 * @extends BaseEntity
 */
@Entity('ip_access_control', { schema: 'admin' })
export class IpAccessControl extends BaseEntity {
    /** IP 주소 */
    @Column({ name: 'ip_address', type: 'inet' })
  ipAddress: string;

  /** IP 범위 (CIDR) */
  @Column({ name: 'ip_range', type: 'cidr', nullable: true })
  ipRange?: string;

  /** 접근 타입 */
  @Column({ name: 'access_type', type: 'varchar', 
    length: 20,
    enum: AccessType })
  accessType: AccessType;

  /** 사유 */
  @Column({ type: 'text', nullable: true })
  reason?: string;

  /** 만료 시간 */
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt?: Date;

  /** 활성화 상태 */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  /** 생성자 ID */
  @Column({ name: 'created_by_id', type: 'uuid', nullable: true })
  createdById?: string;

  // Relations
  /** 생성자 정보 */
  @ManyToOne(() => Admin, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy?: Admin;
}
