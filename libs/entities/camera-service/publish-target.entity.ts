import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Device } from './device.entity';

/**
 * 퍼블리시 프로토콜을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum PublishProtocol {
  /** RTMP 프로토콜 */
  RTMP = 'rtmp',
  /** RTSP 프로토콜 */
  RTSP = 'rtsp',
  /** SRT 프로토콜 */
  SRT = 'srt',
  /** RIST 프로토콜 */
  RIST = 'rist',
}

/**
 * 퍼블리시 타겟 엔티티
 * 
 * 카메라 디바이스에서 스트림을 전송할 대상 서버 정보를 관리하는 엔티티입니다.
 * RTMP, RTSP, SRT, RIST 등 다양한 프로토콜을 지원하며,
 * 연결 상태와 재시도 설정을 포함합니다.
 * 
 * @Entity publish_targets
 * @extends BaseEntity
 */
@Entity('publish_targets', { schema: 'camera' })
export class PublishTarget extends BaseEntity {
    /** 디바이스 ID */
    @Column({ name: 'device_id' })
    deviceId: string;

  /** 타겟 이름 */
  @Column({ name: 'target_name' })
  targetName: string;

  /** 프로토콜 타입 */
  @Column({ name: 'protocol', type: 'enum', enum: PublishProtocol })
  protocol: PublishProtocol;

  /** 서버 URL */
  @Column({ name: 'server_url' })
  serverUrl: string;

  /** 스트림 키 */
  @Column({ name: 'stream_key', nullable: true })
  streamKey: string;

  /** 사용자명 */
  @Column({ name: 'username', nullable: true })
  username: string;

  /** 비밀번호 */
  @Column({ name: 'password', nullable: true })
  password: string;

  /** 포트 번호 */
  @Column({ name: 'port', nullable: true })
  port: number;

  /** 경로 */
  @Column({ name: 'path', nullable: true })
  path: string;

  /** 활성화 상태 */
  @Column({ name: 'is_enabled', default: true })
  isEnabled: boolean;

  /** 기본 타겟 여부 */
  @Column({ name: 'is_primary', default: false })
  isPrimary: boolean;

  /** 재시도 횟수 */
  @Column({ name: 'retry_count', default: 3 })
  retryCount: number;

  /** 타임아웃 (초) */
  @Column({ name: 'timeout_seconds', default: 30 })
  timeoutSeconds: number;

  /** 마지막 연결 시간 */
  @Column({ name: 'last_connected_at', nullable: true })
  lastConnectedAt: Date;

  /** 연결 상태 */
  @Column({ name: 'connection_status', default: 'disconnected' })
  connectionStatus: string;

        // Relations
  /** 디바이스 정보 */
  @ManyToOne('Device', 'publishTargets', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}