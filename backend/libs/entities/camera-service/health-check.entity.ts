import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Device } from './device.entity';

/**
 * 헬스 체크 타입을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum HealthCheckType {
  /** 연결 가능성 체크 */
  REACHABILITY = 'reachability',
  /** 왕복 시간 체크 */
  RTT = 'rtt',
  /** 온도 체크 */
  TEMPERATURE = 'temperature',
  /** SD 카드 체크 */
  SD_CARD = 'sd_card',
  /** 알람 체크 */
  ALARM = 'alarm',
  /** 스트림 품질 체크 */
  STREAM_QUALITY = 'stream_quality',
  /** 디스크 공간 체크 */
  DISK_SPACE = 'disk_space',
}

/**
 * 헬스 체크 엔티티
 * 
 * 카메라 디바이스의 상태를 모니터링하는 헬스 체크 정보를 관리하는 엔티티입니다.
 * 다양한 체크 타입을 지원하며, 임계값과 상태를 추적합니다.
 * 
 * @Entity health_checks
 * @extends BaseEntity
 */
@Entity('health_checks', { schema: 'monitoring' })
export class HealthCheck extends BaseEntity {
    /** 디바이스 ID */
    @Column({ name: 'device_id' })
    deviceId: string;

  /** 체크 타입 */
  @Column({ name: 'check_type', type: 'enum', enum: HealthCheckType })
  checkType: HealthCheckType;

  /** 상태 ('healthy', 'warning', 'critical', 'unknown') */
  @Column({ name: 'status' })
  status: string;

  /** 측정값 */
  @Column({ name: 'value', nullable: true })
  value: string;

  /** 단위 */
  @Column({ name: 'unit', nullable: true })
  unit: string;

  /** 경고 임계값 */
  @Column({ name: 'threshold_warning', nullable: true })
  thresholdWarning: number;

  /** 위험 임계값 */
  @Column({ name: 'threshold_critical', nullable: true })
  thresholdCritical: number;

  /** 메시지 */
  @Column({ name: 'message', nullable: true })
  message: string;

  /** 상세 정보 (JSON) */
  @Column({ name: 'details', type: 'jsonb', nullable: true })
  details: any;

  /** 체크 시간 */
  @Column({ name: 'checked_at' })
  checkedAt: Date;

  /** 다음 체크 시간 */
  @Column({ name: 'next_check_at', nullable: true })
  nextCheckAt: Date;

  /** 활성화 상태 */
  @Column({ name: 'is_enabled', default: true })
  isEnabled: boolean;

        // Relations
  /** 디바이스 정보 */
  @ManyToOne('Device', 'healthChecks', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}