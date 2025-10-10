import { Entity, Column, OneToMany, Index } from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Model } from './model.entity';
// import { NetworkInterface } from './network-interface.entity';
// import { StreamProfile } from './stream-profile.entity';
// import { PublishTarget } from './publish-target.entity';
// import { HealthCheck } from './health-check.entity';
// import { DeviceStatusHistory } from './device-status-history.entity';

/**
 * 카메라 디바이스 상태를 나타내는 열거형
 *
 * @enum {string}
 */
/* eslint-disable no-unused-vars */
export enum CameraStatus {
  /** 프로비저닝됨 - 초기 설정 완료 */
  PROVISIONED = 'provisioned',
  /** 활성 - 정상 작동 중 */
  ACTIVE = 'active',
  /** 비활성 - 일시적으로 사용 중지 */
  INACTIVE = 'inactive',
  /** 유지보수 - 점검 및 수리 중 */
  MAINTENANCE = 'maintenance',
  /** 오류 - 문제 발생으로 사용 불가 */
  ERROR = 'error',
}
/* eslint-enable no-unused-vars */

/**
 * 카메라 디바이스 엔티티
 *
 * 카메라 하드웨어 디바이스의 정보를 관리하는 엔티티입니다.
 * 디바이스의 기본 정보, 위치, 설정 등을 포함합니다.
 *
 * @Entity devices
 * @extends BaseEntity
 *
 * @example
 * ```typescript
 * const device = new Device();
 * device.cameraKey = 'CAM-001';
 * device.status = CameraStatus.ACTIVE;
 * device.latitude = 37.5665;
 * device.longitude = 126.9780;
 * ```
 */
@Entity('devices', { schema: 'camera' })
@Index(['partnerId'])
@Index(['status'])
@Index(['cameraKey'])
export class Device extends BaseEntity {
  /**
   * 파트너 ID
   *
   * @type {string}
   * @description 디바이스가 속한 파트너 조직의 고유 식별자
   */
  @Column({ name: 'partner_id', type: 'uuid' })
  partnerId: string;

  /**
   * 모델 ID
   *
   * @type {string}
   * @description 디바이스의 모델 정보를 참조하는 외래키
   */
  @Column({ name: 'model_id', type: 'uuid' })
  modelId: string;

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
   * 디바이스 이름
   *
   * @type {string}
   * @description 사용자가 설정한 디바이스의 표시 이름
   */
  @Column({ type: 'text' })
  name: string;

  /**
   * 카메라 상태
   *
   * @type {CameraStatus}
   * @description 디바이스의 현재 상태
   * @default CameraStatus.PROVISIONED
   */
  @Column({
    type: 'enum',
    enum: CameraStatus,
    default: CameraStatus.PROVISIONED,
  })
  status: CameraStatus;

  /**
   * 인증 사용자명
   *
   * @type {string}
   * @description 카메라 접근을 위한 사용자명
   */
  @Column({ name: 'credential_username', type: 'text', nullable: true })
  credentialUsername: string;

  /**
   * 인증 비밀번호
   *
   * @type {string}
   * @description 카메라 접근을 위한 비밀번호
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'credential_password', type: 'text', nullable: true })
  credentialPassword: string;

  /**
   * 위치 라벨
   *
   * @type {string}
   * @description 디바이스가 설치된 위치의 설명 (예: "1층 로비", "주차장 입구")
   */
  @Column({ name: 'location_label', type: 'text', nullable: true })
  locationLabel: string;

  /**
   * 위도
   *
   * @type {number}
   * @description 디바이스 설치 위치의 위도 좌표 (소수점 6자리 정밀도)
   */
  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  latitude: number;

  /**
   * 경도
   *
   * @type {number}
   * @description 디바이스 설치 위치의 경도 좌표 (소수점 6자리 정밀도)
   */
  @Column({ type: 'numeric', precision: 9, scale: 6, nullable: true })
  longitude: number;

  /**
   * 설치 높이 (미터)
   *
   * @type {number}
   * @description 지면으로부터의 설치 높이 (소수점 2자리 정밀도)
   */
  @Column({ name: 'install_height_m', type: 'numeric', precision: 5, scale: 2, nullable: true })
  installHeightM: number;

  /**
   * 방향 (도)
   *
   * @type {number}
   * @description 카메라가 향하는 방향의 각도 (0-360도, 소수점 2자리 정밀도)
   */
  @Column({ name: 'orientation_deg', type: 'numeric', precision: 6, scale: 2, nullable: true })
  orientationDeg: number;

  /**
   * 태그 목록
   *
   * @type {string[]}
   * @description 디바이스를 분류하거나 검색하기 위한 태그들
   */
  @Column({ type: 'text', array: true, nullable: true })
  tags: string[];

  /**
   * 메타데이터
   *
   * @type {Record<string, unknown>}
   * @description 디바이스와 관련된 추가 정보를 JSON 형태로 저장
   */
  @Column({ type: 'jsonb', nullable: true })
  meta: Record<string, unknown>;

  // Relations
  // Note: model 관계는 주석 처리 (TypeORM eager loading 이슈로 인해)
  // 필요 시 수동으로 modelId를 통해 조인
  // /**
  //  * 디바이스 모델
  //  *
  //  * @type {any}
  //  * @description 이 디바이스의 모델 정보
  //  */
  // @ManyToOne('Model', { onDelete: 'RESTRICT' })
  // @JoinColumn({ name: 'model_id' })
  // model: any;

  /**
   * 네트워크 인터페이스 목록
   *
   * @type {unknown[]}
   * @description 디바이스의 네트워크 인터페이스들
   */
  @OneToMany('NetworkInterface', 'device')
  networkInterfaces: unknown[];

  /**
   * 스트림 프로필 목록
   *
   * @type {unknown[]}
   * @description 디바이스에서 제공하는 스트림 프로필들
   */
  @OneToMany('StreamProfile', 'device')
  streamProfiles: unknown[];

  /**
   * 퍼블리시 타겟 목록
   *
   * @type {unknown[]}
   * @description 스트림을 전송할 대상들
   */
  @OneToMany('PublishTarget', 'device')
  publishTargets: unknown[];

  /**
   * 헬스 체크 기록
   *
   * @type {unknown[]}
   * @description 디바이스의 상태 점검 기록들
   */
  @OneToMany('HealthCheck', 'device')
  healthChecks: unknown[];

  /**
   * 상태 변경 이력
   *
   * @type {unknown[]}
   * @description 디바이스 상태가 변경된 이력들
   */
  @OneToMany('DeviceStatusHistory', 'device')
  statusHistory: unknown[];
}
