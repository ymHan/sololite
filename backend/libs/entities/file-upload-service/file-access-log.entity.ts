import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { FileMetadata } from './file-metadata.entity';

/**
 * 파일 접근 로그 엔티티
 * 
 * 파일에 대한 접근 기록을 저장하는 테이블입니다.
 * 다운로드, 조회, 삭제 등의 접근 이력을 추적합니다.
 */
@Entity('file_access_logs', { schema: 'audit' })
@Index(['fileId', 'action', 'createdAt'])
@Index(['userId', 'createdAt'])
@Index(['ipAddress', 'createdAt'])
export class FileAccessLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * 파일 ID (외래키)
   */
  @Column({ type: 'uuid' })
  fileId: string;

  /**
   * 파일 메타데이터 (관계)
   */
  @ManyToOne(() => FileMetadata, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fileId' })
  file: FileMetadata;

  /**
   * 접근한 사용자 ID
   */
  @Column({ type: 'uuid', nullable: true })
  userId: string;

  /**
   * 접근한 사용자명
   */
  @Column({ type: 'varchar', length: 100, nullable: true })
  userName: string;

  /**
   * 접근 액션 (view, download, delete, update)
   */
  @Column({ 
    type: 'varchar', 
    length: 20,
    enum: ['view', 'download', 'delete', 'update', 'upload']
  })
  action: string;

  /**
   * IP 주소
   */
  @Column({ type: 'varchar', length: 45 })
  ipAddress: string;

  /**
   * User Agent
   */
  @Column({ type: 'text', nullable: true })
  userAgent: string;

  /**
   * 요청 헤더 (JSON)
   */
  @Column({ type: 'jsonb', nullable: true })
  requestHeaders: Record<string, any>;

  /**
   * 응답 상태 코드
   */
  @Column({ type: 'int', nullable: true })
  statusCode: number;

  /**
   * 응답 시간 (밀리초)
   */
  @Column({ type: 'int', nullable: true })
  responseTime: number;

  /**
   * 에러 메시지 (실패 시)
   */
  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  /**
   * 추가 메타데이터
   */
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  /**
   * 생성 시간
   */
  @CreateDateColumn()
  createdAt: Date;
}
