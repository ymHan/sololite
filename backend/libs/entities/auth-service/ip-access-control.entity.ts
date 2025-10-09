import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * IP 접근 제어 타입을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum IpAccessControlType {
  /** 화이트리스트 - 허용된 IP만 접근 가능 */
  WHITELIST = 'whitelist',
  /** 블랙리스트 - 차단된 IP는 접근 불가 */
  BLACKLIST = 'blacklist',
}

/**
 * IP 접근 제어 엔티티
 * 
 * 특정 IP 주소나 IP 범위에 대한 접근을 제어하는 엔티티입니다.
 * 화이트리스트와 블랙리스트 방식을 지원하여 보안을 강화합니다.
 * 
 * @Entity ip_access_control
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const ipControl = new IpAccessControl();
 * ipControl.name = 'Office Network';
 * ipControl.ipRange = '192.168.1.0/24';
 * ipControl.type = IpAccessControlType.WHITELIST;
 * ```
 */
@Entity('ip_access_control', { schema: 'security' })
@Index(['ipAddress'], { where: 'deletedAt IS NULL' })
@Index(['ipRange'], { where: 'deletedAt IS NULL' })
export class IpAccessControl extends BaseEntity {
    /**
     * 규칙 이름
     * 
     * @type {string}
     * @description IP 접근 제어 규칙의 이름
     */
    @Column({ type: 'text' })
  name: string;

  /**
   * IP 주소
   * 
   * @type {string}
   * @description 단일 IP 주소 (IPv4 또는 IPv6)
   */
  @Column({ name: 'ip_address', type: 'inet', nullable: true })
  ipAddress: string;

  /**
   * IP 범위
   * 
   * @type {string}
   * @description CIDR 표기법의 IP 범위 (예: '192.168.1.0/24')
   */
  @Column({ name: 'ip_range', type: 'inet', nullable: true })
  ipRange: string;

  /**
   * 제어 타입
   * 
   * @type {IpAccessControlType}
   * @description 화이트리스트 또는 블랙리스트 타입
   */
  @Column({ 
    type: 'enum',
    enum: IpAccessControlType,
  })
  type: IpAccessControlType;

  /**
   * 활성화 상태
   * 
   * @type {boolean}
   * @description 규칙이 활성화되어 있는지 여부
   * @default true
   */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  /**
   * 설명
   * 
   * @type {string}
   * @description 규칙에 대한 상세 설명
   */
  @Column({ type: 'text', nullable: true })
  description: string;

  /**
   * 생성자 ID
   * 
   * @type {string}
   * @description 규칙을 생성한 사용자의 고유 식별자
   */
  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string;

      }
