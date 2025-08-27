import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('sprite_indexes')
@Index(['videoId'])
@Index(['clipId'])
@Index(['deletedAt'])
export class SpriteIndex {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'video_id', type: 'uuid', nullable: true })
  videoId: string;

  @Column({ name: 'clip_id', type: 'uuid', nullable: true })
  clipId: string;

  @Column({ name: 'vtt_path', type: 'text' })
  vttPath: string;

  @Column({ name: 'sprite_path', type: 'text' })
  spritePath: string;

  @Column({ name: 'tile_width', type: 'int' })
  tileWidth: number;

  @Column({ name: 'tile_height', type: 'int' })
  tileHeight: number;

  @Column({ name: 'tiles_per_row', type: 'int' })
  tilesPerRow: number;

  @Column({ name: 'tiles_per_column', type: 'int' })
  tilesPerColumn: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string;
}
