import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 디바이스 이벤트 엔티티
 * 
 * 카메라 디바이스에서 발생하는 이벤트를 관리하는 엔티티입니다.
 * 모션 감지, 알람, 시스템 이벤트 등을 기록하고 처리 상태를 추적합니다.
 * 
 * @Entity device_events
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const event = new DeviceEvent();
 * event.deviceId = 'device-uuid';
 * event.vendor = 'dahua';
 * event.eventType = 'MotionDetect';
 * event.severity = 'info';
 * event.eventTime = new Date();
 * event.payloadRaw = { channel: 0, status: 'Start' };
 * ```
 */
@Entity('device_events', { schema: 'events' })
@Index(['deviceId', 'eventTime'])
@Index(['handled'])
@Index(['eventType', 'eventTime'])
export class DeviceEvent extends BaseEntity {
  /**
   * 디바이스 ID
   * 
   * @type {string}
   * @description 이벤트가 발생한 카메라 디바이스의 고유 식별자
   */
  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  /**
   * 제조사
   * 
   * @type {string}
   * @description 카메라 제조사명 (예: 'dahua', 'hikvision', 'axis')
   * @default 'dahua'
   */
  @Column({ type: 'text', default: 'dahua' })
  vendor: string;

  /**
   * 이벤트 타입
   * 
   * @type {string}
   * @description 이벤트의 종류 (예: 'MotionDetect', 'AlarmLocal', 'VideoLoss', 'VideoBlind')
   */
  @Column({ name: 'event_type', type: 'text' })
  eventType: string;

  /**
   * 심각도
   * 
   * @type {string}
   * @description 이벤트의 심각도 레벨 (예: 'info', 'warning', 'error', 'critical')
   */
  @Column({ type: 'text', nullable: true })
  severity: string;

  /**
   * 이벤트 발생 시간
   * 
   * @type {Date}
   * @description 디바이스에서 이벤트가 실제로 발생한 시간
   */
  @Column({ name: 'event_time', type: 'timestamptz' })
  eventTime: Date;

  /**
   * 수신 시간
   * 
   * @type {Date}
   * @description 시스템에서 이벤트를 수신한 시간
   * @default now()
   */
  @Column({ name: 'received_at', type: 'timestamptz', default: () => 'now()' })
  receivedAt: Date;

  /**
   * 원본 페이로드
   * 
   * @type {any}
   * @description 디바이스에서 전송된 원본 이벤트 데이터
   */
  @Column({ name: 'payload_raw', type: 'jsonb', default: {} })
  payloadRaw: Record<string, any>;

  /**
   * 상관 ID
   * 
   * @type {string}
   * @description 관련 이벤트들을 그룹화하기 위한 식별자
   */
  @Column({ name: 'correl_id', type: 'text', nullable: true })
  correlId: string;

  /**
   * 처리 완료 여부
   * 
   * @type {boolean}
   * @description 이벤트가 처리되었는지 여부
   * @default false
   */
  @Column({ type: 'boolean', default: false })
  handled: boolean;

  /**
   * 참고 사항
   * 
   * @type {string}
   * @description 이벤트 처리에 대한 추가 정보나 메모
   */
  @Column({ type: 'text', nullable: true })
  notes: string;

  // Relations
  /**
   * 카메라 디바이스 정보
   * 
   * @type {any}
   * @description 이벤트가 발생한 카메라 디바이스
   */
  @ManyToOne('Device', 'deviceEvents', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'device_id' })
  device: any;
}
