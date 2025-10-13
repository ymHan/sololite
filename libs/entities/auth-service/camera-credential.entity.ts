import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Camera } from './camera.entity';

/**
 * 인증 정보 상태를 나타내는 열거형
 * 
 * @enum {string}
 */
export enum CredentialStatus {
  /** 활성 - 정상 사용 가능 */
  ACTIVE = 'active',
  /** 회전 중 - 새로운 인증 정보로 교체 중 */
  ROTATING = 'rotating',
  /** 취소됨 - 사용 불가 */
  REVOKED = 'revoked',
}

/**
 * 카메라 인증 정보 엔티티
 * 
 * 카메라 디바이스의 인증 정보를 관리하는 엔티티입니다.
 * 사용자명과 비밀번호 해시를 저장하며, 상태와 활성 기간을 관리합니다.
 * 
 * @Entity camera_credentials
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const credential = new CameraCredential();
 * credential.cameraId = 'camera-123';
 * credential.username = 'admin';
 * credential.passwordHash = 'hashed-password';
 * credential.activeFrom = new Date();
 * ```
 */
@Entity('camera_credentials', { schema: 'auth' })
export class CameraCredential extends BaseEntity {
    /**
     * 카메라 ID
     * 
     * @type {string}
     * @description 이 인증 정보가 속한 카메라의 고유 식별자
     */
    @Column({ name: 'camera_id', type: 'uuid' })
  cameraId: string;

  /**
   * 사용자명
   * 
   * @type {string}
   * @description 카메라 접근을 위한 사용자명
   */
  @Column({ type: 'text' })
  username: string;

  /**
   * 비밀번호 해시
   * 
   * @type {string}
   * @description 카메라 접근을 위한 비밀번호의 암호화된 해시값
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'password_hash', type: 'text' })
  passwordHash: string;

  /**
   * 인증 정보 상태
   * 
   * @type {CredentialStatus}
   * @description 인증 정보의 현재 상태
   * @default CredentialStatus.ACTIVE
   */
  @Column({ type: 'enum', enum: CredentialStatus, default: CredentialStatus.ACTIVE })
  status: CredentialStatus;

  /**
   * 활성 시작 시간
   * 
   * @type {Date}
   * @description 이 인증 정보가 활성화된 시간
   */
  @Column({ name: 'active_from', type: 'timestamptz' })
  activeFrom: Date;

  /**
   * 활성 종료 시간
   * 
   * @type {Date | null}
   * @description 이 인증 정보가 비활성화되는 시간 (null이면 무제한)
   */
  @Column({ name: 'active_until', type: 'timestamptz', nullable: true })
  activeUntil: Date | null;

  /**
   * Wowza 동기화 시간
   * 
   * @type {Date | null}
   * @description Wowza 서버와 마지막으로 동기화된 시간
   */
  @Column({ name: 'wowza_synced_at', type: 'timestamptz', nullable: true })
  wowzaSyncedAt: Date | null;

        // Relations
  /**
   * 카메라 정보
   * 
   * @type {Camera}
   * @description 이 인증 정보가 속한 카메라 정보
   */
  @ManyToOne(() => Camera, (camera) => camera.credentials)
  @JoinColumn({ name: 'camera_id' })
  camera: Camera;
}
