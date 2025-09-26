import {
  Entity,
  Column,
  ManyToOne,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';
// import { Device } from './device.entity';

/**
 * 스트림 역할을 나타내는 열거형
 * 
 * @enum {string}
 */
export enum StreamRole {
  /** 메인 스트림 */
  MAIN = 'main',
  /** 서브 스트림 1 */
  SUB1 = 'sub1',
  /** 서브 스트림 2 */
  SUB2 = 'sub2',
  /** 서브 스트림 3 */
  SUB3 = 'sub3',
}

/**
 * 스트림 프로필 엔티티
 * 
 * 카메라 디바이스의 비디오 스트림 설정을 관리하는 엔티티입니다.
 * 해상도, 프레임 레이트, 비트레이트, 코덱 등의 설정을 저장하며,
 * RTSP URL과 인증 정보도 포함합니다.
 * 
 * @Entity stream_profiles
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const profile = new StreamProfile();
 * profile.deviceId = 'device-123';
 * profile.profileName = 'High Quality';
 * profile.streamRole = StreamRole.MAIN;
 * profile.resolutionWidth = 1920;
 * profile.resolutionHeight = 1080;
 * profile.frameRate = 30;
 * profile.bitrateKbps = 4000;
 * ```
 */
@Entity('stream_profiles', { schema: 'camera' })
export class StreamProfile extends BaseEntity {
    /**
     * 디바이스 ID
     * 
     * @type {string}
     * @description 이 스트림 프로필이 속한 디바이스의 고유 식별자
     */
    @Column({ name: 'device_id' })
    deviceId: string;

  /**
   * 프로필 이름
   * 
   * @type {string}
   * @description 스트림 프로필의 사용자 정의 이름
   */
  @Column({ name: 'profile_name' })
  profileName: string;

  /**
   * 스트림 역할
   * 
   * @type {StreamRole}
   * @description 스트림의 역할 (메인 또는 서브 스트림)
   */
  @Column({ name: 'stream_role', type: 'enum', enum: StreamRole })
  streamRole: StreamRole;

  /**
   * 해상도 너비
   * 
   * @type {number}
   * @description 비디오 해상도의 가로 픽셀 수
   */
  @Column({ name: 'resolution_width' })
  resolutionWidth: number;

  /**
   * 해상도 높이
   * 
   * @type {number}
   * @description 비디오 해상도의 세로 픽셀 수
   */
  @Column({ name: 'resolution_height' })
  resolutionHeight: number;

  /**
   * 프레임 레이트
   * 
   * @type {number}
   * @description 비디오의 프레임 레이트 (fps)
   */
  @Column({ name: 'frame_rate' })
  frameRate: number;

  /**
   * 비트레이트 (Kbps)
   * 
   * @type {number}
   * @description 비디오 스트림의 비트레이트
   */
  @Column({ name: 'bitrate_kbps' })
  bitrateKbps: number;

  /**
   * 코덱
   * 
   * @type {string}
   * @description 비디오 코덱 (예: 'H264', 'H265', 'MJPEG')
   * @default 'H264'
   */
  @Column({ name: 'codec', default: 'H264' })
  codec: string;

  /**
   * 품질 레벨
   * 
   * @type {string}
   * @description 비디오 품질 레벨 (예: 'high', 'medium', 'low')
   * @default 'medium'
   */
  @Column({ name: 'quality_level', default: 'medium' })
  qualityLevel: string;

  /**
   * 활성화 상태
   * 
   * @type {boolean}
   * @description 스트림 프로필이 활성화되어 있는지 여부
   * @default true
   */
  @Column({ name: 'is_enabled', default: true })
  isEnabled: boolean;

  /**
   * 기본 프로필 여부
   * 
   * @type {boolean}
   * @description 이 프로필이 디바이스의 기본 스트림 프로필인지 여부
   * @default false
   */
  @Column({ name: 'is_default', default: false })
  isDefault: boolean;

  /**
   * 스트림 URL
   * 
   * @type {string}
   * @description 스트림에 접근할 수 있는 URL
   */
  @Column({ name: 'stream_url', nullable: true })
  streamUrl: string;

  /**
   * RTSP 경로
   * 
   * @type {string}
   * @description RTSP 스트림의 경로
   */
  @Column({ name: 'rtsp_path', nullable: true })
  rtspPath: string;

  /**
   * 인증 필요 여부
   * 
   * @type {boolean}
   * @description 스트림 접근에 인증이 필요한지 여부
   * @default false
   */
  @Column({ name: 'authentication_required', default: false })
  authenticationRequired: boolean;

  /**
   * 사용자명
   * 
   * @type {string}
   * @description 스트림 접근을 위한 사용자명
   */
  @Column({ name: 'username', nullable: true })
  username: string;

  /**
   * 비밀번호
   * 
   * @type {string}
   * @description 스트림 접근을 위한 비밀번호
   * @security 민감한 정보이므로 로그에 출력하지 않음
   */
  @Column({ name: 'password', nullable: true })
  password: string;

        // Relations
  /**
   * 디바이스 정보
   * 
   * @type {any}
   * @description 이 스트림 프로필이 속한 디바이스 정보
   */
  @ManyToOne('Device', 'streamProfiles', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  device: any;
}