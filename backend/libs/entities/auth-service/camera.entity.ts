import {
  Entity,
  Column,
  OneToMany
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { CameraCredential } from './camera-credential.entity';

/**
 * 디바이스 상태를 나타내는 열거형
 * 
 * @enum {string}
 */
export enum DeviceStatus {
  /** 활성 - 정상 작동 중 */
  ACTIVE = 'active',
  /** 비활성 - 일시적으로 사용 중지 */
  INACTIVE = 'inactive',
  /** 취소됨 - 접근 권한이 취소됨 */
  REVOKED = 'revoked',
}

/**
 * 카메라 엔티티
 * 
 * 인증 서비스에서 관리하는 카메라 디바이스 정보를 저장하는 엔티티입니다.
 * 파트너별로 카메라를 등록하고 관리하며, 인증 정보와 함께 관리됩니다.
 * 
 * @Entity cameras
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const camera = new Camera();
 * camera.partnerId = 'partner-123';
 * camera.cameraKey = 'CAM-001';
 * camera.model = 'Axis M3045-V';
 * camera.status = DeviceStatus.ACTIVE;
 * ```
 */
@Entity('cameras', { schema: 'auth' })
export class Camera extends BaseEntity {
    /**
     * 파트너 ID
     * 
     * @type {string}
     * @description 카메라를 소유한 파트너 조직의 고유 식별자
     */
    @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  /**
   * 카메라 키
   * 
   * @type {string}
   * @description 카메라를 식별하는 고유한 키값
   * @unique
   */
  @Column({ name: 'camera_key', type: 'text', unique: true })
  cameraKey: string;

  /**
   * 모델명
   * 
   * @type {string | null}
   * @description 카메라의 모델명 또는 제품명
   */
  @Column({ type: 'text', nullable: true })
  model: string | null;

  /**
   * 디바이스 상태
   * 
   * @type {DeviceStatus}
   * @description 카메라의 현재 상태
   * @default DeviceStatus.ACTIVE
   */
  @Column({ type: 'enum', enum: DeviceStatus, default: DeviceStatus.ACTIVE })
  status: DeviceStatus;

  /**
   * 시리얼 번호
   * 
   * @type {string | null}
   * @description 카메라의 시리얼 번호
   */
  @Column({ name: 'serial_number', type: 'text', nullable: true })
  serialNumber: string | null;

  /**
   * 펌웨어 버전
   * 
   * @type {string | null}
   * @description 카메라의 펌웨어 버전
   */
  @Column({ name: 'firmware_version', type: 'text', nullable: true })
  firmwareVersion: string | null;

  /**
   * 마지막 접속 시간
   * 
   * @type {Date | null}
   * @description 카메라가 마지막으로 접속한 시간
   */
  @Column({ name: 'last_seen_at', type: 'timestamptz', nullable: true })
  lastSeenAt: Date | null;

  /**
   * 메타데이터
   * 
   * @type {any | null}
   * @description 카메라의 추가 메타데이터 (JSON 형태)
   */
  @Column({ type: 'jsonb', nullable: true })
  metadata: any | null;

  /**
   * 메모
   * 
   * @type {string | null}
   * @description 카메라에 대한 추가 설명이나 메모
   */
  @Column({ type: 'text', nullable: true })
  note: string | null;

        // Relations
  /**
   * 카메라 인증 정보 목록
   * 
   * @type {CameraCredential[]}
   * @description 이 카메라의 인증 정보들
   */
  @OneToMany(() => CameraCredential, (credential) => credential.camera)
  credentials: CameraCredential[];
}
