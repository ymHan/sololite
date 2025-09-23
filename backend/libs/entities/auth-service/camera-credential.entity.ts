import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Camera } from './camera.entity';

export enum CredentialStatus {
  ACTIVE = 'active',
  ROTATING = 'rotating',
  REVOKED = 'revoked',
}

@Entity('camera_credentials')
export class CameraCredential extends BaseEntity {
    @Column({ name: 'camera_id', type: 'uuid' })
  cameraId: string;

  @Column({ type: 'text' })
  username: string;

  @Column({ name: 'password_hash', type: 'text' })
  passwordHash: string;

  @Column({ type: 'enum', enum: CredentialStatus, default: CredentialStatus.ACTIVE })
  status: CredentialStatus;

  @Column({ name: 'active_from', type: 'timestamptz' })
  activeFrom: Date;

  @Column({ name: 'active_until', type: 'timestamptz', nullable: true })
  activeUntil: Date | null;

  @Column({ name: 'wowza_synced_at', type: 'timestamptz', nullable: true })
  wowzaSyncedAt: Date | null;

        // Relations
  @ManyToOne(() => Camera, (camera) => camera.credentials)
  @JoinColumn({ name: 'camera_id' })
  camera: Camera;
}
