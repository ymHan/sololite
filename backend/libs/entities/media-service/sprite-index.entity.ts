import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Video } from './video.entity';
import { Clip } from './clip.entity';

@Entity('sprite_indexes')
export class SpriteIndex extends BaseEntity {
    @Column({ name: 'video_id', type: 'uuid', nullable: true })
  videoId: string | null;

  @Column({ name: 'clip_id', type: 'uuid', nullable: true })
  clipId: string | null;

  @Column({ name: 'vtt_path', type: 'text' })
  vttPath: string;

  @Column({ name: 'sprite_path', type: 'text' })
  spritePath: string;

  @Column({ name: 'tile_width', type: 'integer' })
  tileWidth: number;

  @Column({ name: 'tile_height', type: 'integer' })
  tileHeight: number;

  @Column({ name: 'tiles_per_row', type: 'integer' })
  tilesPerRow: number;

  @Column({ name: 'tiles_per_column', type: 'integer' })
  tilesPerColumn: number;

        @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  // Relations
  @ManyToOne(() => Video, (video) => video.spriteIndexes, { nullable: true })
  @JoinColumn({ name: 'video_id' })
  video: Video | null;

  @ManyToOne(() => Clip, (clip) => clip.spriteIndexes, { nullable: true })
  @JoinColumn({ name: 'clip_id' })
  clip: Clip | null;
}
