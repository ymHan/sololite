import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { WowzaMetric } from './wowza-metric.entity';
import { WowzaMetricLatest } from './wowza-metric-latest.entity';
import { WowzaAppMetric } from './wowza-app-metric.entity';
import { WowzaAppMetricLatest } from './wowza-app-metric-latest.entity';
import { WowzaNodePartnerAcl } from './wowza-node-partner-acl.entity';

@Entity('wowza_node')
export class WowzaNode {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'inet' })
  host: string;

  @Column({ type: 'integer', default: 8087 })
  api_port: number;

  @Column({ type: 'integer', default: 1935 })
  rtmp_port: number;

  @Column({ type: 'integer', default: 80 })
  hls_port_http: number;

  @Column({ type: 'integer', default: 443 })
  hls_port_https: number;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @Column({ type: 'integer' })
  vlan: number;

  @Column({ type: 'integer', default: 0 })
  weight_bias: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updated_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  last_seen: Date;

  @Column({ type: 'boolean', default: false })
  drain_mode: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true })
  maintenance_until: Date;

  @Column({ type: 'integer', nullable: true })
  max_sessions: number;

  @Column({ type: 'integer', nullable: true })
  max_egress_mbps: number;

  // Relations
  @OneToMany(() => WowzaMetric, metric => metric.node)
  metrics: WowzaMetric[];

  @OneToMany(() => WowzaMetricLatest, metricLatest => metricLatest.node)
  metrics_latest: WowzaMetricLatest[];

  @OneToMany(() => WowzaAppMetric, appMetric => appMetric.node)
  app_metrics: WowzaAppMetric[];

  @OneToMany(() => WowzaAppMetricLatest, appMetricLatest => appMetricLatest.node)
  app_metrics_latest: WowzaAppMetricLatest[];

  @OneToMany(() => WowzaNodePartnerAcl, acl => acl.node)
  partner_acls: WowzaNodePartnerAcl[];
}
