import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Video } from './video.entity';
import { Clip } from './clip.entity';

@Entity('thumbnails')
export class Thumbnail extends BaseEntity {
    @Column({ name: 'video_id', type: 'uuid', nullable: true })
  videoId: string | null;

  @Column({ name: 'clip_id', type: 'uuid', nullable: true })
  clipId: string | null;

  @Column({ name: 'file_path', type: 'text' })
  filePath: string;

  @Column({ name: 'file_name', type: 'text', nullable: true })
  fileName: string | null;

  @Column({ type: 'integer' })
  width: number;

  @Column({ type: 'integer' })
  height: number;

  @Column({ name: 'frame_time_seconds', type: 'integer', nullable: true })
  frameTimeSeconds: number | null;

        @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  // Relations
  @ManyToOne(() => Video, (video) => video.thumbnails, { nullable: true })
  @JoinColumn({ name: 'video_id' })
  video: Video | null;

  @ManyToOne(() => Clip, (clip) => clip.thumbnails, { nullable: true })
  @JoinColumn({ name: 'clip_id' })
  clip: Clip | null;
}
