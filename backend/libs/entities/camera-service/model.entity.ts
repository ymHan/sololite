import {
  Entity,
  Column,
  OneToMany,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Device } from './device.entity';
// import { ModelCapabilities } from './model-capabilities.entity';
// import { Firmware } from './firmware.entity';

/**
 * 마운트 타입을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum MountType {
  /** 돔 카메라 */
  DOME = 'dome',
  /** 불릿 카메라 */
  BULLET = 'bullet',
  /** PTZ 카메라 */
  PTZ = 'ptz',
  /** 기타 */
  OTHER = 'other',
}

/**
 * 카메라 모델 엔티티
 * 
 * 카메라 하드웨어 모델의 사양과 기능을 정의하는 엔티티입니다.
 * 제조사, 모델 코드, 기술적 사양 등을 저장하여
 * 디바이스 등록 시 참조 정보로 사용됩니다.
 * 
 * @Entity models
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const model = new Model();
 * model.vendor = 'Axis';
 * model.modelCode = 'M3045-V';
 * model.mount = MountType.DOME;
 * model.maxResolution = '1920x1080';
 * model.maxFpsMain = 30;
 * ```
 */
@Entity('models', { schema: 'camera' })
@Index(['vendor'])
@Index(['modelCode'])
export class Model extends BaseEntity {
    /**
     * 제조사
     * 
     * @type {string}
     * @description 카메라 제조사명 (예: 'Axis', 'Hikvision', 'Dahua')
     */
    @Column({ type: 'text' })
  vendor: string;

  /**
   * 제품군
   * 
   * @type {string}
   * @description 카메라의 제품군 또는 시리즈명
   */
  @Column({ type: 'text' })
  family: string;

  /**
   * 모델 코드
   * 
   * @type {string}
   * @description 카메라의 모델 코드 또는 제품명
   */
  @Column({ name: 'model_code', type: 'text' })
  modelCode: string;

  /**
   * 마운트 타입
   * 
   * @type {MountType}
   * @description 카메라의 마운트 타입
   * @default MountType.OTHER
   */
  @Column({
    type: 'enum',
    enum: MountType,
    default: MountType.OTHER,
  })
  mount: MountType;

  /**
   * 센서 크기 (인치)
   * 
   * @type {number}
   * @description 이미지 센서의 크기 (소수점 2자리 정밀도)
   */
  @Column({ name: 'sensor_inches', type: 'numeric', precision: 4, scale: 2 })
  sensorInches: number;

  /**
   * 최대 해상도
   * 
   * @type {string}
   * @description 카메라가 지원하는 최대 해상도 (예: '1920x1080', '4K')
   */
  @Column({ name: 'max_resolution', type: 'text' })
  maxResolution: string;

  /**
   * 최대 프레임 레이트
   * 
   * @type {number}
   * @description 메인 스트림의 최대 프레임 레이트 (fps)
   */
  @Column({ name: 'max_fps_main', type: 'int' })
  maxFpsMain: number;

  /**
   * 가변 초점 범위
   * 
   * @type {string}
   * @description 가변 초점 렌즈의 초점 거리 범위 (예: '2.8-12mm')
   */
  @Column({ name: 'varifocal_range', type: 'text', nullable: true })
  varifocalRange: string;

  /**
   * 최대 조리개
   * 
   * @type {string}
   * @description 렌즈의 최대 조리개 값 (예: 'F1.4', 'F2.0')
   */
  @Column({ name: 'aperture_max', type: 'text', nullable: true })
  apertureMax: string;

  /**
   * IR 거리 (미터)
   * 
   * @type {number}
   * @description 적외선 LED의 유효 조명 거리
   */
  @Column({ name: 'ir_distance_m', type: 'int', nullable: true })
  irDistanceM: number;

  /**
   * WDR 성능 (dB)
   * 
   * @type {number}
   * @description 와이드 다이나믹 레인지 성능
   */
  @Column({ name: 'wdr_db', type: 'int', nullable: true })
  wdrDb: number;

  /**
   * 오디오 입출력
   * 
   * @type {string}
   * @description 오디오 입출력 포트 정보
   */
  @Column({ name: 'audio_in_out', type: 'text', nullable: true })
  audioInOut: string;

  /**
   * 알람 입출력
   * 
   * @type {string}
   * @description 알람 입출력 포트 정보
   */
  @Column({ name: 'alarm_in_out', type: 'text', nullable: true })
  alarmInOut: string;

  /**
   * 최대 SD 카드 용량 (GB)
   * 
   * @type {number}
   * @description 지원하는 SD 카드의 최대 용량
   */
  @Column({ name: 'sd_max_gb', type: 'int', nullable: true })
  sdMaxGb: number;

  /**
   * IP 보호 등급
   * 
   * @type {string}
   * @description 방수/방진 등급 (예: 'IP66', 'IP67')
   */
  @Column({ name: 'protection_ip', type: 'text', nullable: true })
  protectionIp: string;

  /**
   * IK 보호 등급
   * 
   * @type {string}
   * @description 충격 보호 등급 (예: 'IK10')
   */
  @Column({ name: 'protection_ik', type: 'text', nullable: true })
  protectionIk: string;

  /**
   * PoE 지원 여부
   * 
   * @type {boolean}
   * @description Power over Ethernet 지원 여부
   */
  @Column({ type: 'boolean', nullable: true })
  poe: boolean;

  /**
   * 12V DC 지원 여부
   * 
   * @type {boolean}
   * @description 12V 직류 전원 지원 여부
   */
  @Column({ name: 'power_12vdc', type: 'boolean', nullable: true })
  power12vdc: boolean;

  /**
   * 지원 코덱 목록
   * 
   * @type {string[]}
   * @description 지원하는 비디오 코덱 목록 (예: ['H.264', 'H.265', 'MJPEG'])
   */
  @Column({ name: 'codec_support', type: 'text', array: true, nullable: true })
  codecSupport: string[];

  /**
   * ONVIF 프로필 목록
   * 
   * @type {string[]}
   * @description 지원하는 ONVIF 프로필 목록
   */
  @Column({ name: 'onvif_profiles', type: 'text', array: true, nullable: true })
  onvifProfiles: string[];

  /**
   * 지원 프로토콜 목록
   * 
   * @type {string[]}
   * @description 지원하는 네트워크 프로토콜 목록 (예: ['HTTP', 'RTSP', 'ONVIF'])
   */
  @Column({ type: 'text', array: true, nullable: true })
  protocols: string[];

  /**
   * 작동 온도 범위
   * 
   * @type {string}
   * @description 카메라가 정상 작동하는 온도 범위 (예: '-20°C ~ +60°C')
   */
  @Column({ name: 'operating_temp', type: 'text', nullable: true })
  operatingTemp: string;

  /**
   * 총 대역폭 (Mbps)
   * 
   * @type {number}
   * @description 카메라가 사용할 수 있는 총 네트워크 대역폭
   */
  @Column({ name: 'total_bw_mbps', type: 'int', nullable: true })
  totalBwMbps: number;

        // Relations
  /**
   * 이 모델을 사용하는 디바이스 목록
   * 
   * @type {any[]}
   * @description 이 모델을 기반으로 한 디바이스들
   */
  @OneToMany('Device', 'model')
  devices: any[];

  /**
   * 모델 기능 목록
   * 
   * @type {any[]}
   * @description 이 모델이 지원하는 기능들
   */
  @OneToMany('ModelCapabilities', 'model')
  capabilities: any[];

  /**
   * 펌웨어 목록
   * 
   * @type {any[]}
   * @description 이 모델에 적용 가능한 펌웨어들
   */
  @OneToMany('Firmware', 'model')
  firmwares: any[];
}