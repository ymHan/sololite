import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
// import { Device } from './device.entity';

export enum NetIfType {
  ETHERNET = 'ethernet',
  WIFI = 'wifi',
  CELLULAR = 'cellular',
}

@Entity('network_interfaces')
export class NetworkInterface extends BaseEntity {
    @Column({ name: 'device_id' })
    deviceId: string;

  @Column({ name: 'interface_name' })
  interfaceName: string;

  @Column({ name: 'interface_type', type: 'enum', enum: NetIfType })
  interfaceType: NetIfType;

  @Column({ name: 'ip_address', nullable: true })
  ipAddress: string;

  @Column({ name: 'subnet_mask', nullable: true })
  subnetMask: string;

  @Column({ name: 'gateway', nullable: true })
  gateway: string;

  @Column({ name: 'mac_address', nullable: true })
  macAddress: string;

  @Column({ name: 'is_primary', default: false })
  isPrimary: boolean;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'bandwidth_mbps', nullable: true })
  bandwidthMbps: number;

  @Column({ name: 'signal_strength', nullable: true })
  signalStrength: number;

  @Column({ name: 'connection_quality', nullable: true })
  connectionQuality: string;

  @Column({ name: 'last_seen_at', nullable: true })
  lastSeenAt: Date;

        // Relations
  @ManyToOne('Device', 'networkInterfaces', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}