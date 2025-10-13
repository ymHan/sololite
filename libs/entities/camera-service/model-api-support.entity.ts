import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * 모델 API 지원 엔티티
 * 
 * 카메라 모델별로 지원하는 API 엔드포인트를 관리하는 엔티티입니다.
 * 각 모델이 어떤 API를 지원하는지, 최소 펌웨어 버전 요구사항 등을 저장합니다.
 * 
 * @Entity model_api_support
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const support = new ModelApiSupport();
 * support.modelId = 'model-uuid';
 * support.apiId = 123;
 * support.supported = true;
 * support.minFirmware = '2.800.0000000.28.R';
 * support.notes = 'PTZ 기능 지원';
 * ```
 */
@Entity('model_api_support', { schema: 'camera' })
@Index(['modelId'])
@Index(['apiId'])
@Index(['supported'])
export class ModelApiSupport extends BaseEntity {
  /**
   * 모델 ID
   * 
   * @type {string}
   * @description 카메라 모델의 고유 식별자
   */
  @Column({ name: 'model_id', type: 'uuid' })
  modelId: string;

  /**
   * API ID
   * 
   * @type {number}
   * @description API 엔드포인트의 고유 식별자
   */
  @Column({ name: 'api_id', type: 'bigint' })
  apiId: number;

  /**
   * 지원 여부
   * 
   * @type {boolean}
   * @description 이 모델이 해당 API를 지원하는지 여부
   * @default true
   */
  @Column({ type: 'boolean', default: true })
  supported: boolean;

  /**
   * 최소 펌웨어 버전
   * 
   * @type {string}
   * @description API 사용을 위한 최소 펌웨어 버전 요구사항
   */
  @Column({ name: 'min_firmware', type: 'text', nullable: true })
  minFirmware: string;

  /**
   * 참고 사항
   * 
   * @type {string}
   * @description API 지원에 대한 추가 정보나 주의사항
   */
  @Column({ type: 'text', nullable: true })
  notes: string;

  // Relations
  /**
   * 카메라 모델 정보
   * 
   * @type {any}
   * @description 이 API 지원 정보가 속한 카메라 모델
   */
  @ManyToOne('Model', 'apiSupports', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'model_id' })
  model: any;

  /**
   * API 엔드포인트 정보
   * 
   * @type {any}
   * @description 지원하는 API 엔드포인트
   */
  @ManyToOne('ApiEndpoint', 'modelSupports', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'api_id' })
  apiEndpoint: any;
}
