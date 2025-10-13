import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * 파일 타입 열거형
 */
export enum FileType {
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  ARCHIVE = 'archive',
  AUDIO = 'audio',
  OTHER = 'other',
}

/**
 * 파일 상태 열거형
 */
export enum FileStatus {
  UPLOADING = 'uploading',
  COMPLETED = 'completed',
  FAILED = 'failed',
  DELETED = 'deleted',
}

/**
 * 파일 메타데이터 엔티티
 *
 * 업로드된 파일의 메타데이터 정보를 저장하는 테이블입니다.
 * 파일의 기본 정보, 저장 위치, 접근 권한 등을 관리합니다.
 */
@Entity('file_metadata', { schema: 'files' })
@Index(['originalName', 'uploadedBy'])
@Index(['fileType', 'createdAt'])
@Index(['status', 'createdAt'])
export class FileMetadata {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * 원본 파일명
   */
  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName: string;

  /**
   * 저장된 파일명 (UUID 기반)
   */
  @Column({ name: 'stored_name', type: 'varchar', length: 255, unique: true })
  storedName: string;

  /**
   * 파일 확장자
   */
  @Column({ type: 'varchar', length: 10 })
  extension: string;

  /**
   * MIME 타입
   */
  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  mimeType: string;

  /**
   * 파일 크기 (바이트)
   */
  @Column({ type: 'bigint' })
  size: number;

  /**
   * 파일 타입 (image, video, document, archive, etc.)
   */
  @Column({ name: 'file_type', type: 'enum', enum: FileType })
  fileType: FileType;

  /**
   * 파일 저장 경로
   */
  @Column({ name: 'file_path', type: 'varchar', length: 500 })
  filePath: string;

  /**
   * 파일 URL (접근 가능한 URL)
   */
  @Column({ name: 'file_url', type: 'varchar', length: 500 })
  fileUrl: string;

  /**
   * 파일 해시 (MD5)
   */
  @Column({ type: 'varchar', length: 32, nullable: true })
  hash: string;

  /**
   * 업로드한 사용자 ID
   */
  @Column({ name: 'uploaded_by', type: 'uuid', nullable: true })
  uploadedBy: string;

  /**
   * 파일 상태 (uploading, completed, failed, deleted)
   */
  @Column({
    type: 'enum',
    enum: FileStatus,
    default: FileStatus.UPLOADING,
  })
  status: FileStatus;

  /**
   * 파일 설명
   */
  @Column({ type: 'text', nullable: true })
  description: string;

  /**
   * 태그 (검색용)
   */
  @Column({ type: 'text', array: true, default: [] })
  tags: string[];

  /**
   * 메타데이터 (JSON 형태의 추가 정보)
   */
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  /**
   * 만료일 (선택적)
   */
  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date;

  /**
   * 다운로드 횟수
   */
  @Column({ name: 'download_count', type: 'int', default: 0 })
  downloadCount: number;

  /**
   * 마지막 접근 시간
   */
  @Column({ name: 'last_accessed_at', type: 'timestamp', nullable: true })
  lastAccessedAt: Date;

  /**
   * 생성 시간
   */
  @CreateDateColumn()
  createdAt: Date;

  /**
   * 업데이트 시간
   */
  @UpdateDateColumn()
  updatedAt: Date;
}
