import { BaseEntity } from '@libs/shared/entities/base.entity';
import { Entity, Column, Index } from 'typeorm';

/**
 * 📹 카메라 세션 엔티티
 * 카메라와의 실시간 제어 세션을 관리하는 엔티티
 */
@Entity('camera_sessions', { schema: 'camera' })
@Index(['deviceId', 'sessionStatus'])
@Index(['sessionId'], { unique: true })
export class CameraSession extends BaseEntity {
  /** 세션 고유 ID */
  @Column({ name: 'session_id', type: 'text', unique: true })
  sessionId: string;

  /** 디바이스 ID */
  @Column({ name: 'device_id', type: 'uuid' })
  deviceId: string;

  /** 파트너 ID */
  @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  /** 세션 타입 (control, monitoring, recording, maintenance) */
  @Column({ name: 'session_type', type: 'varchar', length: 20 })
  sessionType: string;

  /** 세션 상태 (active, paused, terminated, expired) */
  @Column({ name: 'session_status', type: 'varchar', length: 20, default: 'active' })
  sessionStatus: string;

  /** 세션 시작 시간 */
  @Column({ name: 'session_start_time', type: 'timestamptz' })
  sessionStartTime: Date;

  /** 세션 종료 시간 */
  @Column({ name: 'session_end_time', type: 'timestamptz', nullable: true })
  sessionEndTime?: Date;

  /** 마지막 활동 시간 */
  @Column({ name: 'last_activity_time', type: 'timestamptz' })
  lastActivityTime: Date;

  /** 연결 정보 (프로토콜, 포트, 인증 정보 등) */
  @Column({ name: 'connection_info', type: 'jsonb', default: '{}' })
  connectionInfo: Record<string, any>;

  /** 현재 상태 정보 */
  @Column({ name: 'current_status', type: 'jsonb', default: '{}' })
  currentStatus: Record<string, any>;

  /** 현재 패닐/틸트 위치 */
  @Column({ name: 'current_pan_tilt', type: 'jsonb', default: '{}' })
  currentPanTilt: Record<string, any>;

  /** 현재 줌/포커스 위치 */
  @Column({ name: 'current_zoom_focus', type: 'jsonb', default: '{}' })
  currentZoomFocus: Record<string, any>;

  /** 활성 명령 수 */
  @Column({ name: 'active_commands', type: 'int', default: 0 })
  activeCommands: number;

  /** 총 명령 수 */
  @Column({ name: 'total_commands', type: 'int', default: 0 })
  totalCommands: number;

  /** 에러 발생 횟수 */
  @Column({ name: 'error_count', type: 'int', default: 0 })
  errorCount: number;

  /** 세션 품질 점수 (0-100) */
  @Column({ name: 'quality_score', type: 'int', nullable: true })
  qualityScore?: number;

  /** 서버 IP 주소 */
  @Column({ name: 'server_ip', type: 'inet', nullable: true })
  serverIp?: string;

  /** 클라이언트 IP 주소 */
  @Column({ name: 'client_ip', type: 'inet', nullable: true })
  clientIp?: string;

  /** 세션 종료 사유 */
  @Column({ name: 'termination_reason', type: 'varchar', length: 100, nullable: true })
  terminationReason?: string;

  /** 세션 타임아웃 시간 (초) */
  @Column({ name: 'timeout_seconds', type: 'int', default: 3600 })
  timeoutSeconds: number;

  /** 알림 설정 */
  @Column({ name: 'notification_settings', type: 'jsonb', default: '{}' })
  notificationSettings: Record<string, any>;

  /** 세션 메타데이터 */
  @Column({ name: 'metadata', type: 'jsonb', default: '{}' })
  metadata: Record<string, any>;
}
