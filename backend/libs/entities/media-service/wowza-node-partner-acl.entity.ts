import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { WowzaNode } from './wowza-node.entity';

@Entity('wowza_node_partner_acl')
export class WowzaNodePartnerAcl {
  @PrimaryColumn({ type: 'bigint' })
  node_id: number;

  @PrimaryColumn({ type: 'uuid' })
  partner_id: string;

  @Column({ type: 'boolean', default: true })
  allowed: boolean;

  // Relations
  @ManyToOne(() => WowzaNode, node => node.partner_acls)
  @JoinColumn({ name: 'node_id' })
  node: WowzaNode;
}
