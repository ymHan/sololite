import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Device } from './device.entity';

export enum NetIfType {
  ETHERNET = 'ethernet',
  WIFI = 'wifi',
  CELLULAR = 'cellular',
}

@Entity('network_interfaces')
export class NetworkInterface {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  @Column({ name: 'if_type', type: 'enum', enum: NetIfType, default: NetIfType.ETHERNET })
  ifType: NetIfType;

  @Column({ name: 'mac_address', type: 'text', nullable: true })
  macAddress: string | null;

  @Column({ name: 'ipv4_address', type: 'inet', nullable: true })
  ipv4Address: string | null;

  @Column({ name: 'ipv4_gateway', type: 'inet', nullable: true })
  ipv4Gateway: string | null;

  @Column({ name: 'ipv4_netmask', type: 'inet', nullable: true })
  ipv4Netmask: string | null;

  @Column({ name: 'vlan_id', type: 'integer', nullable: true })
  vlanId: number | null;

  @Column({ name: 'poe_enabled', type: 'boolean', nullable: true })
  poeEnabled: boolean | null;

  @Column({ type: 'integer', nullable: true })
  mtu: number | null;

  @Column({ name: 'dns_servers', type: 'inet', array: true, nullable: true })
  dnsServers: string[] | null;

  @Column({ name: 'ntp_servers', type: 'text', array: true, nullable: true })
  ntpServers: string[] | null;

  @Column({ type: 'boolean', nullable: true })
  reachable: boolean | null;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean;

  @Column({ name: 'last_checked_at', type: 'timestamptz', nullable: true })
  lastCheckedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Device, (device) => device.networkInterfaces)
  @JoinColumn({ name: 'device_id' })
  device: Device;
}
