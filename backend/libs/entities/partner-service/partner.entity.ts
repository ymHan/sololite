import {
  Entity,
  Column,
  Index,
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 파트너 타입
 */
export enum PartnerType {
  ORGANIZATION = 'ORGANIZATION',
  INDIVIDUAL = 'INDIVIDUAL',
  ENTERPRISE = 'ENTERPRISE',
  GOVERNMENT = 'GOVERNMENT',
  NON_PROFIT = 'NON_PROFIT',
}

/**
 * 파트너 상태
 */
export enum PartnerStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING = 'PENDING',
}

/**
 * 파트너 엔티티
 * 
 * 시스템의 파트너 조직 정보를 관리하는 엔티티입니다.
 * API 키, 활성화 상태 등을 저장하여
 * 파트너별 서비스 접근을 제어합니다.
 * 
 * @Entity partners
 * @extends BaseEntity
 */
@Entity('partners', { schema: 'partner' })
@Index(['apiKey'])
@Index(['isActive'])
@Index(['type'])
@Index(['status'])
export class Partner extends BaseEntity {

  /** 파트너 이름 */
  @Column({ type: 'varchar', length: 255 })
  name: string;

  /** 파트너 설명 */
  @Column({ type: 'text', nullable: true })
  description: string;

  /** 파트너 타입 */
  @Column({ 
    type: 'enum', 
    enum: PartnerType,
    default: PartnerType.ORGANIZATION 
  })
  type: PartnerType;

  /** 담당자 이메일 */
  @Column({ type: 'varchar', length: 255, nullable: true, name: 'contact_email' })
  contactEmail: string;

  /** 담당자 전화번호 */
  @Column({ type: 'varchar', length: 50, nullable: true, name: 'contact_phone' })
  contactPhone: string;

  /** 주소 */
  @Column({ type: 'text', nullable: true })
  address: string;

  /** 웹사이트 URL */
  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  /** 도시 */
  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  /** 국가 */
  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string;

  /** 파트너 상태 */
  @Column({ 
    type: 'enum', 
    enum: PartnerStatus,
    default: PartnerStatus.PENDING 
  })
  status: PartnerStatus;

  /** API 키 */
  @Column({ type: 'char', length: 64, unique: true, name: 'api_key' })
  apiKey: string;

  /** API 키 만료 시간 */
  @Column({ type: 'timestamptz', nullable: true, name: 'api_key_expires_at' })
  apiKeyExpiresAt: Date;

  /** 활성화 상태 */
  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  /** 생성자 ID */
  @Column({ type: 'uuid', nullable: true, name: 'created_by' })
  createdBy: string;

  /** 수정자 ID */
  @Column({ type: 'uuid', nullable: true, name: 'updated_by' })
  updatedBy: string;
}