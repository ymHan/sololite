import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Channel } from './channel.entity';
import { ReservationLog } from './reservation-log.entity';

export enum ReservationStatus {
  WAITING = 'waiting',
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('recording_reservations')
export class RecordingReservation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  @Column({ name: 'channel_key', type: 'varchar', length: 100 })
  channelKey: string;

  @Column({ name: 'start_time', type: 'timestamptz' })
  startTime: Date;

  @Column({ name: 'end_time', type: 'timestamptz' })
  endTime: Date;

  @Column({ name: 'job_id', type: 'varchar', length: 100, nullable: true })
  jobId: string | null;

  @Column({ type: 'enum', enum: ReservationStatus, default: ReservationStatus.WAITING })
  status: ReservationStatus;

  @Column({ name: 'overlay_required', type: 'boolean', default: false })
  overlayRequired: boolean;

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason: string | null;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ name: 'created_by_type', type: 'varchar', length: 20, nullable: true })
  createdByType: string | null;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Channel, (channel) => channel.reservations, { nullable: false })
  @JoinColumn({ name: 'channel_key', referencedColumnName: 'channelKey' })
  channel: Channel;

  @OneToMany(() => ReservationLog, (log) => log.reservation)
  logs: ReservationLog[];
}
