import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { PartnerEntity } from './partner.entity';
import { RecordingReservationEntity } from './recording-reservation.entity';

@Entity('channels')
export class ChannelEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => PartnerEntity, (partner) => partner.channels, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partner_id' })
  partner: PartnerEntity;

  @Column({ name: 'partner_id' })
  partnerId: string;

  @Column({ length: 100, unique: true })
  channelKey: string;

  @Column({ length: 255 })
  name: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => RecordingReservationEntity, (reservation) => reservation.channel)
  reservations: RecordingReservationEntity[];
}
