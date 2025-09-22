import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';
// import { Model } from './model.entity';

@Entity('model_capabilities')
export class ModelCapabilities {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'model_id' })
  @Index()
  modelId: string;

  @Column({ name: 'max_resolution_width' })
  maxResolutionWidth: number;

  @Column({ name: 'max_resolution_height' })
  maxResolutionHeight: number;

  @Column({ name: 'max_frame_rate' })
  maxFrameRate: number;

  @Column({ name: 'supported_codecs', type: 'text', array: true })
  supportedCodecs: string[];

  @Column({ name: 'supported_protocols', type: 'text', array: true })
  supportedProtocols: string[];

  @Column({ name: 'has_audio', default: false })
  hasAudio: boolean;

  @Column({ name: 'has_ptz', default: false })
  hasPtz: boolean;

  @Column({ name: 'has_ir', default: false })
  hasIr: boolean;

  @Column({ name: 'has_wdr', default: false })
  hasWdr: boolean;

  @Column({ name: 'has_ai_detection', default: false })
  hasAiDetection: boolean;

  @Column({ name: 'max_channels', default: 1 })
  maxChannels: number;

  @Column({ name: 'storage_capacity_gb', nullable: true })
  storageCapacityGb: number;

  @Column({ name: 'power_consumption_w', nullable: true })
  powerConsumptionW: number;

  @Column({ name: 'operating_temperature_min', nullable: true })
  operatingTemperatureMin: number;

  @Column({ name: 'operating_temperature_max', nullable: true })
  operatingTemperatureMax: number;

  @Column({ name: 'ip_rating', nullable: true })
  ipRating: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  // Relations
  @ManyToOne('Model', 'capabilities', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  model: any;
}
