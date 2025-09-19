import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Model } from './model.entity';

export enum CameraStatus {
  PROVISIONED = 'provisioned',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  MAINTENANCE = 'maintenance',
  ERROR = 'error',
}

@Entity('devices')
@Index(['partnerId'], { where: 'deleted_at IS NULL' })
@Index(['status'], { where: 'deleted_at IS NULL' })
@Index(['cameraKey'], { where: 'deleted_at IS NULL' })
export class Device {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  partnerId: string;

  @Column({ type: 'uuid' })
  modelId: string;

  @Column({ type: 'text', unique: true })
  cameraKey: string;

  @Column({ type: 'text', nullable: true })
  name: string;

  @Column({
    type: 'enum',
    enum: CameraStatus,
    default: CameraStatus.PROVISIONED,
  })
  status: CameraStatus;

  @Column({ type: 'text', nullable: true })
  credentialUsername: string;

  @Column({ type: 'text', nullable: true })
  locationLabel: string;

  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  latitude: number;

  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  longitude: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  installHeightM: number;

  @Column({ type: 'numeric', precision: 6, scale: 2, nullable: true })
  orientationDeg: number;

  @Column({ type: 'text', array: true, nullable: true })
  tags: string[];

  @Column({ type: 'jsonb', nullable: true })
  meta: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @ManyToOne(() => Model, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'modelId' })
  model: Model;
}