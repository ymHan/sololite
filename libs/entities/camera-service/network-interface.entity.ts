import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Device } from './device.entity';

/**
 * 네트워크 인터페이스 타입을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum NetIfType {
  /** 이더넷 */
  ETHERNET = 'ethernet',
  /** Wi-Fi */
  WIFI = 'wifi',
  /** 셀룰러 */
  CELLULAR = 'cellular',
}

/**
 * 네트워크 인터페이스 엔티티
 * 
 * 카메라 디바이스의 네트워크 인터페이스 정보를 관리하는 엔티티입니다.
 * 이더넷, Wi-Fi, 셀룰러 등 다양한 네트워크 연결 방식을 지원하며,
 * 각 인터페이스의 설정과 상태를 추적합니다.
 * 
 * @Entity network_interfaces
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const netIf = new NetworkInterface();
 * netIf.deviceId = 'device-123';
 * netIf.interfaceName = 'eth0';
 * netIf.interfaceType = NetIfType.ETHERNET;
 * netIf.ipAddress = '192.168.1.100';
 * netIf.isPrimary = true;
 * ```
 */
@Entity('network_interfaces', { schema: 'camera' })
export class NetworkInterface extends BaseEntity {
    /**
     * 디바이스 ID
     * 
     * @type {string}
     * @description 이 네트워크 인터페이스가 속한 디바이스의 고유 식별자
     */
    @Column({ name: 'device_id' })
    deviceId: string;

  /**
   * 인터페이스 이름
   * 
   * @type {string}
   * @description 네트워크 인터페이스의 이름 (예: 'eth0', 'wlan0')
   */
  @Column({ name: 'interface_name' })
  interfaceName: string;

  /**
   * 인터페이스 타입
   * 
   * @type {NetIfType}
   * @description 네트워크 인터페이스의 타입
   */
  @Column({ name: 'interface_type', type: 'enum', enum: NetIfType })
  interfaceType: NetIfType;

  /**
   * IP 주소
   * 
   * @type {string}
   * @description 인터페이스에 할당된 IP 주소
   */
  @Column({ name: 'ip_address', nullable: true })
  ipAddress: string;

  /**
   * 서브넷 마스크
   * 
   * @type {string}
   * @description 네트워크의 서브넷 마스크
   */
  @Column({ name: 'subnet_mask', nullable: true })
  subnetMask: string;

  /**
   * 게이트웨이
   * 
   * @type {string}
   * @description 기본 게이트웨이 주소
   */
  @Column({ name: 'gateway', nullable: true })
  gateway: string;

  /**
   * MAC 주소
   * 
   * @type {string}
   * @description 네트워크 인터페이스의 물리적 주소
   */
  @Column({ name: 'mac_address', nullable: true })
  macAddress: string;

  /**
   * 기본 인터페이스 여부
   * 
   * @type {boolean}
   * @description 이 인터페이스가 디바이스의 기본 네트워크 인터페이스인지 여부
   * @default false
   */
  @Column({ name: 'is_primary', default: false })
  isPrimary: boolean;

  /**
   * 활성화 상태
   * 
   * @type {boolean}
   * @description 인터페이스가 활성화되어 있는지 여부
   * @default true
   */
  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  /**
   * 대역폭 (Mbps)
   * 
   * @type {number}
   * @description 인터페이스의 최대 대역폭
   */
  @Column({ name: 'bandwidth_mbps', nullable: true })
  bandwidthMbps: number;

  /**
   * 신호 강도
   * 
   * @type {number}
   * @description 무선 인터페이스의 신호 강도 (dBm)
   */
  @Column({ name: 'signal_strength', nullable: true })
  signalStrength: number;

  /**
   * 연결 품질
   * 
   * @type {string}
   * @description 네트워크 연결의 품질 상태 (예: 'excellent', 'good', 'poor')
   */
  @Column({ name: 'connection_quality', nullable: true })
  connectionQuality: string;

  /**
   * 마지막 확인 시간
   * 
   * @type {Date}
   * @description 인터페이스가 마지막으로 활성 상태로 확인된 시간
   */
  @Column({ name: 'last_seen_at', nullable: true })
  lastSeenAt: Date;

        // Relations
  /**
   * 디바이스 정보
   * 
   * @type {any}
   * @description 이 네트워크 인터페이스가 속한 디바이스 정보
   */
  @ManyToOne('Device', 'networkInterfaces', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}