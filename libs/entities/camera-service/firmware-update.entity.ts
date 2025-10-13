import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Device } from './device.entity';
import { Firmware } from './firmware.entity';

/**
 * 펌웨어 업데이트 상태
 * 
 * @enum {string}
 */
export enum FirmwareUpdateStatus {
  /** 대기 중 */
  PENDING = 'pending',
  /** 다운로드 중 */
  DOWNLOADING = 'downloading',
  /** 다운로드 완료 */
  DOWNLOADED = 'downloaded',
  /** 설치 중 */
  INSTALLING = 'installing',
  /** 검증 중 */
  VERIFYING = 'verifying',
  /** 완료 */
  COMPLETED = 'completed',
  /** 실패 */
  FAILED = 'failed',
  /** 롤백됨 */
  ROLLED_BACK = 'rolled_back',
  /** 취소됨 */
  CANCELLED = 'cancelled',
}

/**
 * 펌웨어 업데이트 엔티티
 * 
 * 카메라 디바이스의 펌웨어 업데이트 이력 및 상태를 추적하는 엔티티입니다.
 * 다운로드, 설치, 검증 등 각 단계의 진행 상황을 기록하며,
 * 백업 및 롤백 기능을 지원합니다.
 * 
 * @Entity firmware_updates
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const update = new FirmwareUpdate();
 * update.deviceId = 'device-uuid';
 * update.firmwareId = 'firmware-uuid';
 * update.fromVersion = '2.800.30.R';
 * update.toVersion = '2.840.39.R';
 * update.status = FirmwareUpdateStatus.PENDING;
 * ```
 */
@Entity('firmware_updates', { schema: 'camera' })
@Index(['deviceId'])
@Index(['status'])
@Index(['scheduledAt'])
export class FirmwareUpdate extends BaseEntity {
  /**
   * 디바이스 ID
   * 
   * @type {string}
   * @description 펌웨어를 업데이트할 디바이스의 고유 식별자
   */
  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  /**
   * 펌웨어 ID
   * 
   * @type {string}
   * @description 업데이트할 펌웨어의 고유 식별자
   */
  @Column({ name: 'firmware_id', type: 'uuid' })
  firmwareId: string;

  /**
   * 이전 버전
   * 
   * @type {string | null}
   * @description 업데이트 전 펌웨어 버전
   */
  @Column({ name: 'from_version', type: 'text', nullable: true })
  fromVersion: string | null;

  /**
   * 목표 버전
   * 
   * @type {string}
   * @description 업데이트할 펌웨어 버전
   */
  @Column({ name: 'to_version', type: 'text' })
  toVersion: string;

  /**
   * 업데이트 상태
   * 
   * @type {FirmwareUpdateStatus}
   * @description 현재 업데이트 진행 상태
   * @default FirmwareUpdateStatus.PENDING
   */
  @Column({
    type: 'enum',
    enum: FirmwareUpdateStatus,
    default: FirmwareUpdateStatus.PENDING,
  })
  status: FirmwareUpdateStatus;

  /**
   * 진행률
   * 
   * @type {number}
   * @description 업데이트 진행률 (0-100%)
   * @default 0
   */
  @Column({ name: 'progress_percent', type: 'int', default: 0 })
  progressPercent: number;

  /**
   * 시작 시간
   * 
   * @type {Date | null}
   * @description 업데이트 시작 시간
   */
  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  /**
   * 완료 시간
   * 
   * @type {Date | null}
   * @description 업데이트 완료 시간
   */
  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  /**
   * 에러 메시지
   * 
   * @type {string | null}
   * @description 업데이트 실패 시 에러 메시지
   */
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  /**
   * 에러 코드
   * 
   * @type {string | null}
   * @description 업데이트 실패 시 에러 코드
   */
  @Column({ name: 'error_code', type: 'text', nullable: true })
  errorCode: string | null;

  /**
   * 재시도 횟수
   * 
   * @type {number}
   * @description 현재까지 재시도한 횟수
   * @default 0
   */
  @Column({ name: 'retry_count', type: 'int', default: 0 })
  retryCount: number;

  /**
   * 최대 재시도 횟수
   * 
   * @type {number}
   * @description 최대 재시도 가능 횟수
   * @default 3
   */
  @Column({ name: 'max_retries', type: 'int', default: 3 })
  maxRetries: number;

  /**
   * 다운로드 URL
   * 
   * @type {string | null}
   * @description 펌웨어 파일 다운로드 URL
   */
  @Column({ name: 'download_url', type: 'text', nullable: true })
  downloadUrl: string | null;

  /**
   * 체크섬 검증 여부
   * 
   * @type {boolean}
   * @description 펌웨어 파일의 체크섬 검증 완료 여부
   * @default false
   */
  @Column({ name: 'checksum_verified', type: 'boolean', default: false })
  checksumVerified: boolean;

  /**
   * 백업 생성 여부
   * 
   * @type {boolean}
   * @description 현재 펌웨어의 백업 생성 여부
   * @default false
   */
  @Column({ name: 'backup_created', type: 'boolean', default: false })
  backupCreated: boolean;

  /**
   * 백업 경로
   * 
   * @type {string | null}
   * @description 백업 파일의 저장 경로
   */
  @Column({ name: 'backup_path', type: 'text', nullable: true })
  backupPath: string | null;

  /**
   * 시작한 사용자
   * 
   * @type {string | null}
   * @description 업데이트를 시작한 사용자의 ID
   */
  @Column({ name: 'initiated_by', type: 'uuid', nullable: true })
  initiatedBy: string | null;

  /**
   * 예약 시간
   * 
   * @type {Date | null}
   * @description 예약 업데이트의 실행 시간
   */
  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt: Date | null;

  /**
   * 메타데이터
   * 
   * @type {any}
   * @description 업데이트 관련 추가 정보 (JSON)
   */
  @Column({ type: 'jsonb', default: {} })
  metadata: any;

  // Relations

  /**
   * 디바이스
   * 
   * @type {Device}
   * @description 업데이트 대상 디바이스
   */
  @ManyToOne(() => Device)
  @JoinColumn({ name: 'device_id' })
  device: Device;

  /**
   * 펌웨어
   * 
   * @type {Firmware}
   * @description 업데이트할 펌웨어
   */
  @ManyToOne(() => Firmware)
  @JoinColumn({ name: 'firmware_id' })
  firmware: Firmware;
}

