import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Clip } from './clip.entity';
import { Thumbnail } from './thumbnail.entity';
import { SpriteIndex } from './sprite-index.entity';

export enum VideoStatus {
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
  ARCHIVED = 'archived',
}

export enum VideoType {
  RECORDING = 'recording',
  CLIP = 'clip',
  SNAPSHOT = 'snapshot',
}

@Entity('videos')
export class Video {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  @Column({ name: 'channel_key', type: 'varchar', length: 100, nullable: true })
  channelKey: string | null;

  @Column({ name: 'camera_id', type: 'uuid', nullable: true })
  cameraId: string | null;

  @Column({ name: 'file_path', type: 'text' })
  filePath: string;

  @Column({ name: 'file_name', type: 'text', nullable: true })
  fileName: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  format: string | null;

  @Column({ name: 'duration_seconds', type: 'integer', nullable: true })
  durationSeconds: number | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  resolution: string | null;

  @Column({ type: 'enum', enum: VideoStatus, default: VideoStatus.INGEST })
  status: VideoStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  // Relations
  @OneToMany(() => Clip, (clip) => clip.video)
  clips: Clip[];

  @OneToMany(() => Thumbnail, (thumbnail) => thumbnail.video)
  thumbnails: Thumbnail[];

  @OneToMany(() => SpriteIndex, (spriteIndex) => spriteIndex.video)
  spriteIndexes: SpriteIndex[];
}
