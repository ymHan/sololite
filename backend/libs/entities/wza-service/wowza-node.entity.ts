import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('wowza_node')
@Index(['enabled'], { where: 'enabled IS NOT NULL' })
@Index(['vlan'], { where: 'vlan IS NOT NULL' })
export class WowzaNodeEntity {
  @PrimaryGeneratedColumn('bigint')
  id: number;

  @Column({ type: 'text', unique: true })
  name: string;

  @Column({ type: 'inet' })
  host: string;

  @Column({ type: 'int', default: 8087 })
  apiPort: number;

  @Column({ type: 'int', default: 1935 })
  rtmpPort: number;

  @Column({ type: 'int', default: 80 })
  hlsPortHttp: number;

  @Column({ type: 'int', default: 443 })
  hlsPortHttps: number;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @Column({ type: 'int' })
  vlan: number;

  @Column({ type: 'int', default: 0 })
  weightBias: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastSeen: Date;

  @Column({ type: 'boolean', default: false })
  drainMode: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  maintenanceUntil: Date;

  @Column({ type: 'int', nullable: true })
  maxSessions: number;

  @Column({ type: 'int', nullable: true })
  maxEgressMbps: number;
}
