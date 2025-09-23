import {
  Entity,
  Column,
  OneToMany
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { CameraCredential } from './camera-credential.entity';

export enum DeviceStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  REVOKED = 'revoked',
}

@Entity('cameras')
export class Camera extends BaseEntity {
    @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  @Column({ name: 'camera_key', type: 'text', unique: true })
  cameraKey: string;

  @Column({ type: 'text', nullable: true })
  model: string | null;

  @Column({ type: 'enum', enum: DeviceStatus, default: DeviceStatus.ACTIVE })
  status: DeviceStatus;

  @Column({ type: 'text', nullable: true })
  note: string | null;

        // Relations
  @OneToMany(() => CameraCredential, (credential) => credential.camera)
  credentials: CameraCredential[];
}
