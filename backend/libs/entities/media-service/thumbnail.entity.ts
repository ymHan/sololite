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
 * 썸네일 엔티티
 * 
 * 비디오나 클립의 썸네일 이미지 정보를 관리하는 엔티티입니다.
 * 파일 경로, 크기, 프레임 시간 등을 저장하여
 * 미리보기 기능을 제공합니다.
 * 
 * @Entity thumbnails
 * @extends BaseEntity
 */
@Entity('thumbnails')
export class Thumbnail extends BaseEntity {
    /** 비디오 ID */
    @Column({ name: 'video_id', type: 'uuid', nullable: true })
  videoId: string | null;

  /** 클립 ID */
  @Column({ name: 'clip_id', type: 'uuid', nullable: true })
  clipId: string | null;

  /** 파일 경로 */
  @Column({ name: 'file_path', type: 'text' })
  filePath: string;

  /** 파일명 */
  @Column({ name: 'file_name', type: 'text', nullable: true })
  fileName: string | null;

  /** 너비 (픽셀) */
  @Column({ type: 'integer' })
  width: number;

  /** 높이 (픽셀) */
  @Column({ type: 'integer' })
  height: number;

  /** 프레임 시간 (초) */
  @Column({ name: 'frame_time_seconds', type: 'integer', nullable: true })
  frameTimeSeconds: number | null;

        /** 생성자 ID */
        @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  /** 수정자 ID */
  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  // Relations
  /** 비디오 정보 */
  @ManyToOne(() => Video, (video) => video.thumbnails, { nullable: true })
  @JoinColumn({ name: 'video_id' })
  video: Video | null;

  /** 클립 정보 */
  @ManyToOne(() => Clip, (clip) => clip.thumbnails, { nullable: true })
  @JoinColumn({ name: 'clip_id' })
  clip: Clip | null;
}
