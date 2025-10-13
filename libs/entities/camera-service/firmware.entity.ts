import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Model } from './model.entity';

/**
 * 펌웨어 엔티티
 * 
 * 카메라 모델별 펌웨어 정보를 관리하는 엔티티입니다.
 * 버전, 빌드 번호, 다운로드 URL, 체크섬 등을 저장하며,
 * 안정성과 호환성 정보를 포함합니다.
 * 
 * @Entity firmwares
 * @extends BaseEntity
 */
@Entity('firmwares', { schema: 'camera' })
export class Firmware extends BaseEntity {
    /** 모델 ID */
    @Column({ name: 'model_id' })
    modelId: string;

  /** 펌웨어 버전 */
  @Column({ name: 'version' })
  version: string;

  /** 빌드 번호 */
  @Column({ name: 'build_number', nullable: true })
  buildNumber: string;

  /** 릴리스 날짜 */
  @Column({ name: 'release_date' })
  releaseDate: Date;

  /** 파일 크기 (바이트) */
  @Column({ name: 'file_size_bytes' })
  fileSizeBytes: number;

  /** MD5 체크섬 */
  @Column({ name: 'checksum_md5', nullable: true })
  checksumMd5: string;

  /** SHA256 체크섬 */
  @Column({ name: 'checksum_sha256', nullable: true })
  checksumSha256: string;

  /** 다운로드 URL */
  @Column({ name: 'download_url', nullable: true })
  downloadUrl: string;

  /** 안정 버전 여부 */
  @Column({ name: 'is_stable', default: true })
  isStable: boolean;

  /** 최신 버전 여부 */
  @Column({ name: 'is_latest', default: false })
  isLatest: boolean;

  /** 릴리스 노트 */
  @Column({ name: 'release_notes', type: 'text', nullable: true })
  releaseNotes: string;

  /** 호환성 매트릭스 (JSON) */
  @Column({ name: 'compatibility_matrix', type: 'jsonb', nullable: true })
  compatibilityMatrix: any;

  /** 설치 가이드 */
  @Column({ name: 'installation_instructions', type: 'text', nullable: true })
  installationInstructions: string;

        // Relations
  /** 모델 정보 */
  @ManyToOne('Model', 'firmwares', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  model: any;
}