import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { PartnerEntity } from './partner.entity';
import { ChannelEntity } from './channel.entity';
import { ReservationStatus } from './reservation-status.enum';
import { ReservationLogEntity } from './reservation-log.entity';

@Entity('recording_reservations')
export class RecordingReservationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => PartnerEntity, (partner) => partner.reservations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partner_id' })
  partner: PartnerEntity;

  @Column({ name: 'partner_id' })
  partnerId: string;

  @ManyToOne(() => ChannelEntity, (channel) => channel.reservations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'channel_key', referencedColumnName: 'channelKey' })
  channel: ChannelEntity;

  @Column({ name: 'channel_key' })
  channelKey: string;

  @Column({ type: 'timestamptz' })
  startTime: Date;

  @Column({ type: 'timestamptz' })
  endTime: Date;

  @Column({ length: 100, nullable: true })
  jobId: string;

  @Column({ type: 'enum', enum: ReservationStatus, default: ReservationStatus.WAITING })
  status: ReservationStatus;

  @Column({ default: false })
  overlayRequired: boolean;

  @Column({ type: 'text', nullable: true })
  cancelReason: string;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @Column({ length: 20, nullable: true })
  createdByType: string;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => ReservationLogEntity, (log) => log.reservation)
  logs: ReservationLogEntity[];
}
