import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Video } from './video.entity';
import { Thumbnail } from './thumbnail.entity';
import { SpriteIndex } from './sprite-index.entity';
import { VideoStatus } from './video.entity';

export enum ClipStatus {
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
}

@Entity('clips')
export class Clip {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'video_id', type: 'uuid' })
  videoId: string;

  @Column({ name: 'start_time_seconds', type: 'integer' })
  startTimeSeconds: number;

  @Column({ name: 'end_time_seconds', type: 'integer' })
  endTimeSeconds: number;

  @Column({ name: 'file_path', type: 'text' })
  filePath: string;

  @Column({ name: 'file_name', type: 'text', nullable: true })
  fileName: string | null;

  @Column({ type: 'enum', enum: VideoStatus, default: VideoStatus.PROCESSING })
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
  @ManyToOne(() => Video, (video) => video.clips)
  @JoinColumn({ name: 'video_id' })
  video: Video;

  @OneToMany(() => Thumbnail, (thumbnail) => thumbnail.clip)
  thumbnails: Thumbnail[];

  @OneToMany(() => SpriteIndex, (spriteIndex) => spriteIndex.clip)
  spriteIndexes: SpriteIndex[];
}
