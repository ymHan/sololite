import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';
import { Video } from './video.entity';
import { Clip } from './clip.entity';

/**
 * 스프라이트 인덱스 엔티티
 * 
 * 비디오나 클립의 스프라이트 시트와 VTT 파일 정보를 관리하는 엔티티입니다.
 * 타일 크기, 배치 정보 등을 저장하여
 * 빠른 썸네일 탐색 기능을 제공합니다.
 * 
 * @Entity sprite_indexes
 * @extends BaseEntity
 */
@Entity('sprite_indexes')
export class SpriteIndex extends BaseEntity {
    /** 비디오 ID */
    @Column({ name: 'video_id', type: 'uuid', nullable: true })
  videoId: string | null;

  /** 클립 ID */
  @Column({ name: 'clip_id', type: 'uuid', nullable: true })
  clipId: string | null;

  /** VTT 파일 경로 */
  @Column({ name: 'vtt_path', type: 'text' })
  vttPath: string;

  /** 스프라이트 파일 경로 */
  @Column({ name: 'sprite_path', type: 'text' })
  spritePath: string;

  /** 타일 너비 (픽셀) */
  @Column({ name: 'tile_width', type: 'integer' })
  tileWidth: number;

  /** 타일 높이 (픽셀) */
  @Column({ name: 'tile_height', type: 'integer' })
  tileHeight: number;

  /** 행당 타일 수 */
  @Column({ name: 'tiles_per_row', type: 'integer' })
  tilesPerRow: number;

  /** 열당 타일 수 */
  @Column({ name: 'tiles_per_column', type: 'integer' })
  tilesPerColumn: number;

        /** 생성자 ID */
        @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  /** 수정자 ID */
  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  // Relations
  /** 비디오 정보 */
  @ManyToOne(() => Video, (video) => video.spriteIndexes, { nullable: true })
  @JoinColumn({ name: 'video_id' })
  video: Video | null;

  /** 클립 정보 */
  @ManyToOne(() => Clip, (clip) => clip.spriteIndexes, { nullable: true })
  @JoinColumn({ name: 'clip_id' })
  clip: Clip | null;
}
