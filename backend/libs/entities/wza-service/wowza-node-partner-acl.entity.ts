import {
  Entity,
  PrimaryColumn,
  Column
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('wowza_node_partner_acl')
export class WowzaNodePartnerAclEntity extends BaseEntity {
  @PrimaryColumn({ type: 'bigint' })
  nodeId: number;

  @PrimaryColumn({ type: 'uuid' })
  partnerId: string;

  @Column({ type: 'boolean', default: true })
  allowed: boolean;
}
