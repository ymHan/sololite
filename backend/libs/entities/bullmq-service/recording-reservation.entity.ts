import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

export enum ReservationStatus {
  WAITING = 'waiting',
  QUEUED = 'queued',
  RECORDING = 'recording',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('recording_reservations', { schema: 'bullmq_service' })
export class RecordingReservation extends BaseEntity {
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

        // Relations
  @ManyToOne('Channel', 'reservations', { nullable: false })
  @JoinColumn({ name: 'channel_key', referencedColumnName: 'channelKey' })
  channel: any;

  @OneToMany('ReservationLog', 'reservation')
  logs: any[];
}
