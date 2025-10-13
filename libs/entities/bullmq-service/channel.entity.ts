import {
  Entity,
  Column,
  Index,
  OneToMany
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

@Entity('channels', { schema: 'bullmq_service' })
@Index(['partnerId'], { where: 'deletedAt IS NULL' })
@Index(['channelKey'], { where: 'deletedAt IS NULL' })
export class Channel extends BaseEntity {
    @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  @Column({ name: 'channel_key', type: 'varchar', length: 100, unique: true })
  channelKey: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

        // Relations
  @OneToMany('RecordingReservation', 'channel')
  reservations: any[];
}