import {
  Entity,
  Column,
  Index
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

/**
 * 비디오 상태를 나타내는 열거형
 * 
 * @enum {string}
 */
export enum VideoStatus {
  /** 수집 중 - 비디오 파일이 시스템에 업로드되는 중 */
  INGEST = 'ingest',
  /** 처리 중 - 비디오 파일이 처리되고 있는 중 */
  PROCESSING = 'processing',
  /** 준비 완료 - 비디오가 재생 가능한 상태 */
  READY = 'ready',
  /** 오류 - 처리 중 오류가 발생한 상태 */
  ERROR = 'error',
}

/**
 * 비디오 엔티티
 * 
 * 미디어 서비스에서 관리하는 비디오 파일의 정보를 저장하는 엔티티입니다.
 * 비디오의 메타데이터, 파일 경로, 상태 등을 관리합니다.
 * 
 * @Entity videos
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const video = new Video();
 * video.filePath = '/videos/2024/01/15/video_001.mp4';
 * video.status = VideoStatus.READY;
 * video.durationSeconds = 120;
 * ```
 */
@Entity('videos')
@Index(['partnerId'], { where: 'deletedAt IS NULL' })
@Index(['channelKey'], { where: 'deletedAt IS NULL' })
@Index(['cameraId'], { where: 'deletedAt IS NULL' })
@Index(['status'], { where: 'deletedAt IS NULL' })
export class Video extends BaseEntity {
    /**
     * 파트너 ID
     * 
     * @type {string}
     * @description 비디오가 속한 파트너 조직의 고유 식별자
     */
    @Column({ type: 'uuid' })
  partnerId: string;

  /**
   * 채널 키
   * 
   * @type {string}
   * @description 비디오가 속한 채널의 고유 식별자
   */
  @Column({ type: 'varchar', length: 100, nullable: true })
  channelKey: string;

  /**
   * 카메라 ID
   * 
   * @type {string}
   * @description 비디오를 녹화한 카메라의 고유 식별자
   */
  @Column({ type: 'uuid', nullable: true })
  cameraId: string;

  /**
   * 파일 경로
   * 
   * @type {string}
   * @description 비디오 파일이 저장된 서버 내 경로
   */
  @Column({ type: 'text' })
  filePath: string;

  /**
   * 파일명
   * 
   * @type {string}
   * @description 비디오 파일의 원본 파일명
   */
  @Column({ type: 'text', nullable: true })
  fileName: string;

  /**
   * 파일 형식
   * 
   * @type {string}
   * @description 비디오 파일의 형식 (예: 'mp4', 'avi', 'mov')
   */
  @Column({ type: 'varchar', length: 16, nullable: true })
  format: string;

  /**
   * 재생 시간 (초)
   * 
   * @type {number}
   * @description 비디오의 총 재생 시간 (초 단위)
   */
  @Column({ type: 'int', nullable: true })
  durationSeconds: number;

  /**
   * 해상도
   * 
   * @type {string}
   * @description 비디오의 해상도 (예: '1920x1080', '1280x720')
   */
  @Column({ type: 'varchar', length: 32, nullable: true })
  resolution: string;

  /**
   * 비디오 상태
   * 
   * @type {VideoStatus}
   * @description 비디오의 현재 처리 상태
   * @default VideoStatus.INGEST
   */
  @Column({
    type: 'enum',
    enum: VideoStatus,
    default: VideoStatus.INGEST,
  })
  status: VideoStatus;

  /**
   * 생성자 ID
   * 
   * @type {string}
   * @description 비디오를 생성한 사용자의 고유 식별자
   */
  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  /**
   * 수정자 ID
   * 
   * @type {string}
   * @description 비디오를 마지막으로 수정한 사용자의 고유 식별자
   */
  @Column({ type: 'uuid', nullable: true })
  updatedBy: string;

      }