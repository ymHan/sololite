import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { ReservationStatus } from './recording-reservation.entity';

@Entity('reservation_logs', { schema: 'bullmq_service' })
export class ReservationLog extends BaseEntity {
      @Column({ name: 'reservation_id', type: 'uuid' })
  reservationId: string;

  @Column({ type: 'enum', enum: ReservationStatus })
  status: ReservationStatus;

  @Column({ type: 'text', nullable: true })
  message: string | null;

  @Column({ name: 'error_code', type: 'varchar', length: 50, nullable: true })
  errorCode: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any> | null;

      // Relations
  @ManyToOne('RecordingReservation', 'logs', { nullable: false })
  @JoinColumn({ name: 'reservation_id' })
  reservation: any;
}
