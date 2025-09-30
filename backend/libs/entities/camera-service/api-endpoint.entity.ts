import {
  Entity,
  Column,
  OneToMany,
  Index
} from 'typeorm';
import { BaseEntity } from '@libs/shared/entities/base.entity';

/**
 * HTTP 메서드를 나타내는 열거형
 * 
 * @enum {string}
 */
export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  DELETE = 'DELETE',
}

/**
 * API 엔드포인트 엔티티
 * 
 * 카메라 제조사별 API 엔드포인트 정보를 관리하는 엔티티입니다.
 * 각 제조사의 API 스펙, 파라미터, 응답 스키마 등을 저장합니다.
 * 
 * @Entity api_endpoints
 * @extends BaseEntity
 * 
 * @example
 * ```typescript
 * const endpoint = new ApiEndpoint();
 * endpoint.vendor = 'dahua';
 * endpoint.category = 'ptz';
 * endpoint.method = HttpMethod.POST;
 * endpoint.path = '/cgi-bin/ptz.cgi';
 * endpoint.paramsSchema = { action: 'startChannel', code: 'Up' };
 * ```
 */
@Entity('api_endpoints', { schema: 'camera' })
@Index(['vendor', 'category', 'method'])
export class ApiEndpoint extends BaseEntity {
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
   * API 카테고리
   * 
   * @type {string}
   * @description API의 기능 카테고리 (예: 'ptz', 'stream', 'system', 'event')
   */
  @Column({ type: 'text' })
  category: string;

  /**
   * HTTP 메서드
   * 
   * @type {HttpMethod}
   * @description HTTP 요청 메서드
   */
  @Column({
    type: 'enum',
    enum: HttpMethod,
  })
  method: HttpMethod;

  /**
   * API 경로
   * 
   * @type {string}
   * @description API 엔드포인트 경로 (예: '/cgi-bin/ptz.cgi', '/ISAPI/PTZCtrl/channels/1/continuous')
   */
  @Column({ type: 'text' })
  path: string;

  /**
   * 파라미터 스키마
   * 
   * @type {any}
   * @description API 요청 파라미터의 JSON 스키마
   */
  @Column({ name: 'params_schema', type: 'jsonb', default: {} })
  paramsSchema: Record<string, any>;

  /**
   * 응답 스키마
   * 
   * @type {any}
   * @description API 응답의 JSON 스키마
   */
  @Column({ name: 'response_schema', type: 'jsonb', default: {} })
  responseSchema: Record<string, any>;

  /**
   * 설명
   * 
   * @type {string}
   * @description API 엔드포인트에 대한 설명
   */
  @Column({ type: 'text', nullable: true })
  description: string;

  /**
   * 활성화 상태
   * 
   * @type {boolean}
   * @description API 엔드포인트가 활성화되어 있는지 여부
   * @default true
   */
  @Column({ name: 'is_enabled', type: 'boolean', default: true })
  isEnabled: boolean;

  // Relations
  /**
   * 모델 API 지원 목록
   * 
   * @type {any[]}
   * @description 이 API를 지원하는 카메라 모델들
   */
  @OneToMany('ModelApiSupport', 'apiEndpoint')
  modelSupports: any[];

  /**
   * API 호출 로그 목록
   * 
   * @type {any[]}
   * @description 이 API에 대한 호출 로그들
   */
  @OneToMany('ApiCallLog', 'apiEndpoint')
  callLogs: any[];
}
