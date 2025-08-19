import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany } from 'typeorm';
import { Device } from './device.entity';
import { ModelCapability } from './model-capability.entity';

export enum MountType {
  DOME = 'dome',
  BULLET = 'bullet',
  PTZ = 'ptz',
  BOX = 'box',
  TURRET = 'turret',
  OTHER = 'other'
}

@Entity('models', { schema: 'camera' })
export class CameraModel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  vendor: string;

  @Column({ type: 'text', nullable: true })
  family: string | null;

  @Column({ name: 'model_code', type: 'text' })
  modelCode: string;

  @Column({ type: 'enum', enum: MountType, default: MountType.OTHER })
  mount: MountType;

  @Column({ name: 'sensor_inches', type: 'numeric', precision: 4, scale: 2, nullable: true })
  sensorInches: number | null;

  @Column({ name: 'max_resolution', type: 'text', nullable: true })
  maxResolution: string | null;

  @Column({ name: 'max_fps_main', type: 'integer', nullable: true })
  maxFpsMain: number | null;

  @Column({ name: 'varifocal_range', type: 'text', nullable: true })
  varifocalRange: string | null;

  @Column({ name: 'aperture_max', type: 'text', nullable: true })
  apertureMax: string | null;

  @Column({ name: 'ir_distance_m', type: 'integer', nullable: true })
  irDistanceM: number | null;

  @Column({ name: 'wdr_db', type: 'integer', nullable: true })
  wdrDb: number | null;

  @Column({ name: 'audio_in_out', type: 'text', nullable: true })
  audioInOut: string | null;

  @Column({ name: 'alarm_in_out', type: 'text', nullable: true })
  alarmInOut: string | null;

  @Column({ name: 'sd_max_gb', type: 'integer', nullable: true })
  sdMaxGb: number | null;

  @Column({ name: 'protection_ip', type: 'text', nullable: true })
  protectionIp: string | null;

  @Column({ name: 'protection_ik', type: 'text', nullable: true })
  protectionIk: string | null;

  @Column({ type: 'boolean', nullable: true })
  poe: boolean | null;

  @Column({ name: 'power_12vdc', type: 'boolean', nullable: true })
  power12vdc: boolean | null;

  @Column({ name: 'codec_support', type: 'text', array: true, nullable: true })
  codecSupport: string[] | null;

  @Column({ name: 'onvif_profiles', type: 'text', array: true, nullable: true })
  onvifProfiles: string[] | null;

  @Column({ type: 'text', array: true, nullable: true })
  protocols: string[] | null;

  @Column({ name: 'operating_temp', type: 'text', nullable: true })
  operatingTemp: string | null;

  @Column({ name: 'total_bw_mbps', type: 'integer', nullable: true })
  totalBwMbps: number | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'jsonb', nullable: true })
  extra: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  // Relations
  @OneToMany(() => Device, device => device.model)
  devices: Device[];

  @OneToMany(() => ModelCapability, capability => capability.model)
  capabilities: ModelCapability[];
}
