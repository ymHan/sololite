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

/**
 * 클립 엔티티
 * 
 * 비디오에서 추출된 클립 정보를 관리하는 엔티티입니다.
 * 시작/종료 시간, 파일 경로, 상태 등을 저장하며,
 * 썸네일과 스프라이트 인덱스와 연관됩니다.
 * 
 * @Entity clips
 * @extends BaseEntity
 */
@Entity('clips')
export class Clip extends BaseEntity {
    /** 비디오 ID */
    @Column({ name: 'video_id', type: 'uuid' })
  videoId: string;

  /** 시작 시간 (초) */
  @Column({ name: 'start_time_seconds', type: 'integer' })
  startTimeSeconds: number;

  /** 종료 시간 (초) */
  @Column({ name: 'end_time_seconds', type: 'integer' })
  endTimeSeconds: number;

  /** 파일 경로 */
  @Column({ name: 'file_path', type: 'text' })
  filePath: string;

  /** 파일명 */
  @Column({ name: 'file_name', type: 'text', nullable: true })
  fileName: string | null;

  /** 상태 */
  @Column({ type: 'enum', enum: VideoStatus, default: VideoStatus.PROCESSING })
  status: VideoStatus;

        /** 생성자 ID */
        @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  /** 수정자 ID */
  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  // Relations
  /** 비디오 정보 */
  @ManyToOne(() => Video, (video) => video.clips)
  @JoinColumn({ name: 'video_id' })
  video: Video;

  /** 썸네일 목록 */
  @OneToMany(() => Thumbnail, (thumbnail) => thumbnail.clip)
  thumbnails: Thumbnail[];

  /** 스프라이트 인덱스 목록 */
  @OneToMany(() => SpriteIndex, (spriteIndex) => spriteIndex.clip)
  spriteIndexes: SpriteIndex[];
}
