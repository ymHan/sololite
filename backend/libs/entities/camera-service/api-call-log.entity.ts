import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * API 호출 로그 엔티티
 * 
 * 카메라 API 호출에 대한 상세한 로그를 관리하는 엔티티입니다.
 * 요청/응답 정보, 성능 메트릭, 에러 정보 등을 저장합니다.
 * 
 * @Entity api_call_logs
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const log = new ApiCallLog();
 * log.deviceId = 'device-uuid';
 * log.apiId = 123;
 * log.requestMethod = 'POST';
 * log.requestPath = '/cgi-bin/ptz.cgi';
 * log.statusCode = 200;
 * log.latencyMs = 150;
 * ```
 */
@Entity('api_call_logs', { schema: 'camera' })
@Index(['apiId', 'calledAt'])
@Index(['deviceId', 'calledAt'])
@Index(['ok'])
export class ApiCallLog extends BaseEntity {
  /**
   * 디바이스 ID
   * 
   * @type {string}
   * @description API를 호출한 카메라 디바이스의 고유 식별자
   */
  @Column({ name: 'device_id', type: 'uuid', nullable: true })
  deviceId: string;

  /**
   * API ID
   * 
   * @type {number}
   * @description 호출된 API 엔드포인트의 고유 식별자
   */
  @Column({ name: 'api_id', type: 'bigint' })
  apiId: number;

  /**
   * 요청 메서드
   * 
   * @type {string}
   * @description HTTP 요청 메서드 (GET, POST, PUT, DELETE)
   */
  @Column({ name: 'request_method', type: 'text' })
  requestMethod: string;

  /**
   * 요청 경로
   * 
   * @type {string}
   * @description API 요청 경로
   */
  @Column({ name: 'request_path', type: 'text' })
  requestPath: string;

  /**
   * 요청 파라미터
   * 
   * @type {any}
   * @description API 요청에 사용된 파라미터들
   */
  @Column({ name: 'request_params', type: 'jsonb', default: {} })
  requestParams: Record<string, any>;

  /**
   * 요청 본문
   * 
   * @type {any}
   * @description API 요청 본문 데이터
   */
  @Column({ name: 'request_body', type: 'jsonb', nullable: true })
  requestBody: Record<string, any>;

  /**
   * 상태 코드
   * 
   * @type {number}
   * @description HTTP 응답 상태 코드
   */
  @Column({ name: 'status_code', type: 'integer', nullable: true })
  statusCode: number;

  /**
   * 응답 본문
   * 
   * @type {any}
   * @description API 응답 본문 데이터
   */
  @Column({ name: 'response_body', type: 'jsonb', nullable: true })
  responseBody: Record<string, any>;

  /**
   * 지연 시간 (밀리초)
   * 
   * @type {number}
   * @description API 호출에 소요된 시간
   */
  @Column({ name: 'latency_ms', type: 'integer', nullable: true })
  latencyMs: number;

  /**
   * 성공 여부
   * 
   * @type {boolean}
   * @description API 호출이 성공했는지 여부 (상태 코드 200-299)
   * @generated
   */
  @Column({ type: 'boolean', generatedType: 'STORED', asExpression: 'status_code >= 200 AND status_code <= 299' })
  ok: boolean;

  /**
   * 에러 메시지
   * 
   * @type {string}
   * @description API 호출 실패 시 에러 메시지
   */
  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string;

  /**
   * 호출 시간
   * 
   * @type {Date}
   * @description API가 호출된 시간
   * @default now()
   */
  @Column({ name: 'called_at', type: 'timestamptz', default: () => 'now()' })
  calledAt: Date;

  // Relations
  /**
   * 카메라 디바이스 정보
   * 
   * @type {any}
   * @description API를 호출한 카메라 디바이스
   */
  @ManyToOne('Device', 'apiCallLogs', {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'device_id' })
  device: any;

  /**
   * API 엔드포인트 정보
   * 
   * @type {any}
   * @description 호출된 API 엔드포인트
   */
  @ManyToOne('ApiEndpoint', 'callLogs', {
    nullable: false,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'api_id' })
  apiEndpoint: any;
}
