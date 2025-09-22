import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
// import { Device } from './device.entity';
// import { ModelCapabilities } from './model-capabilities.entity';
// import { Firmware } from './firmware.entity';

export enum MountType {
  DOME = 'dome',
  BULLET = 'bullet',
  PTZ = 'ptz',
  OTHER = 'other',
}

@Entity('models')
@Index(['vendor'])
@Index(['modelCode'])
export class Model {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  vendor: string;

  @Column({ type: 'text', nullable: true })
  family: string;

  @Column({ type: 'text' })
  modelCode: string;

  @Column({
    type: 'enum',
    enum: MountType,
    default: MountType.OTHER,
  })
  mount: MountType;

  @Column({ type: 'numeric', precision: 4, scale: 2, nullable: true })
  sensorInches: number;

  @Column({ type: 'text', nullable: true })
  maxResolution: string;

  @Column({ type: 'int', nullable: true })
  maxFpsMain: number;

  @Column({ type: 'text', nullable: true })
  varifocalRange: string;

  @Column({ type: 'text', nullable: true })
  apertureMax: string;

  @Column({ type: 'int', nullable: true })
  irDistanceM: number;

  @Column({ type: 'int', nullable: true })
  wdrDb: number;

  @Column({ type: 'text', nullable: true })
  audioInOut: string;

  @Column({ type: 'text', nullable: true })
  alarmInOut: string;

  @Column({ type: 'int', nullable: true })
  sdMaxGb: number;

  @Column({ type: 'text', nullable: true })
  protectionIp: string;

  @Column({ type: 'text', nullable: true })
  protectionIk: string;

  @Column({ type: 'boolean', nullable: true })
  poe: boolean;

  @Column({ type: 'boolean', nullable: true })
  power12vdc: boolean;

  @Column({ type: 'text', array: true, nullable: true })
  codecSupport: string[];

  @Column({ type: 'text', array: true, nullable: true })
  onvifProfiles: string[];

  @Column({ type: 'text', array: true, nullable: true })
  protocols: string[];

  @Column({ type: 'text', nullable: true })
  operatingTemp: string;

  @Column({ type: 'int', nullable: true })
  totalBwMbps: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Relations
  @OneToMany('Device', 'model')
  devices: any[];

  @OneToMany('ModelCapabilities', 'model')
  capabilities: any[];

  @OneToMany('Firmware', 'model')
  firmwares: any[];
}