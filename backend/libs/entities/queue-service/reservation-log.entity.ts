import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { RecordingReservationEntity } from './recording-reservation.entity';
import { ReservationStatus } from './reservation-status.enum';

@Entity('reservation_logs')
export class ReservationLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => RecordingReservationEntity, (reservation) => reservation.logs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'reservation_id' })
  reservation: RecordingReservationEntity;

  @Column({ name: 'reservation_id' })
  reservationId: string;

  @Column({ type: 'enum', enum: ReservationStatus })
  status: ReservationStatus;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ length: 50, nullable: true })
  errorCode: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown>;
}
