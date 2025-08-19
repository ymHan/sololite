import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Video } from './video.entity';
import { Clip } from './clip.entity';

@Entity('thumbnails', { schema: 'media' })
export class Thumbnail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'video_id', type: 'uuid', nullable: true })
  videoId: string | null;

  @Column({ name: 'clip_id', type: 'uuid', nullable: true })
  clipId: string | null;

  @Column({ name: 'file_path', type: 'text' })
  filePath: string;

  @Column({ name: 'file_name', type: 'text', nullable: true })
  fileName: string | null;

  @Column({ type: 'integer', nullable: true })
  width: number | null;

  @Column({ type: 'integer', nullable: true })
  height: number | null;

  @Column({ name: 'frame_time_seconds', type: 'integer', nullable: true })
  frameTimeSeconds: number | null;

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
  @ManyToOne(() => Video, video => video.thumbnails, { nullable: true })
  @JoinColumn({ name: 'video_id' })
  video: Video | null;

  @ManyToOne(() => Clip, clip => clip.thumbnails, { nullable: true })
  @JoinColumn({ name: 'clip_id' })
  clip: Clip | null;
}
