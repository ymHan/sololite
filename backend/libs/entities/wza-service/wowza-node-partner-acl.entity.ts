import {
  Entity,
  PrimaryColumn,
  Column,
} from 'typeorm';

@Entity('wowza_node_partner_acl')
export class WowzaNodePartnerAclEntity {
  @PrimaryColumn({ type: 'bigint' })
  nodeId: number;

  @PrimaryColumn({ type: 'uuid' })
  partnerId: string;

  @Column({ type: 'boolean', default: true })
  allowed: boolean;
}
