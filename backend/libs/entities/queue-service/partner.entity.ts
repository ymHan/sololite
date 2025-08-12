// libs/entities/queue-service/partner.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { ChannelEntity } from './channel.entity';
import { RecordingReservationEntity } from './recording-reservation.entity';

@Entity({ name: 'partners' })
export class PartnerEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'char', length: 64, unique: true })
  apiKey: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => ChannelEntity, (channel) => channel.partner)
  channels: ChannelEntity[];

  @OneToMany(() => RecordingReservationEntity, (reservation) => reservation.partner)
  reservations: RecordingReservationEntity[];
}
