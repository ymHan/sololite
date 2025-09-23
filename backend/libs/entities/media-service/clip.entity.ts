import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Video } from './video.entity';
import { Thumbnail } from './thumbnail.entity';
import { SpriteIndex } from './sprite-index.entity';
import { VideoStatus } from './video.entity';

@Entity('clips')
export class Clip extends BaseEntity {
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
