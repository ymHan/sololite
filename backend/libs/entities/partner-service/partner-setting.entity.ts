import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
  BeforeUpdate,
} from 'typeorm';
import { Partner } from './partner.entity';

/**
 * 파트너별 개별 설정값 관리 엔티티
 * 
 * @description
 * - 파트너별로 다른 설정값을 저장하는 엔티티
 * - JSON 형태로 유연한 데이터 저장 지원
 * - 파트너별 설정 키는 유일해야 함
 */
@Entity('partner_settings')
@Index(['partner_id']) // 파트너별 설정 조회 최적화
@Index(['setting_key']) // 설정 키별 조회 최적화
@Index(['deleted_at']) // soft delete 조회 최적화
@Unique(['partner_id', 'setting_key']) // 파트너별 설정 키는 유일해야 함
export class PartnerSetting {
  /**
   * 설정 고유 식별자 (UUID)
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * 파트너 ID (FK)
   * @example "550e8400-e29b-41d4-a716-446655440001"
   */
  @Column({ type: 'uuid', nullable: false })
  partner_id: string;

  /**
   * 설정 키 (예: max_video_duration_minutes, allowed_formats)
   * @example "max_video_duration_minutes", "allowed_formats", "auto_thumbnail_generation"
   */
  @Column({ type: 'varchar', length: 100, nullable: false })
  setting_key: string;

  /**
   * 설정 값 (JSON 형태로 저장)
   * @example '{"formats": ["mp4", "webm"], "maxSize": 1024}', "120", "true"
   */
  @Column({ type: 'jsonb', nullable: true })
  setting_value: any;

  /**
   * 생성 시각
   * @example "2024-01-01T00:00:00.000Z"
   */
  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  /**
   * 수정 시각 (트리거로 자동 갱신)
   * @example "2024-01-01T00:00:00.000Z"
   */
  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  /**
   * soft delete 시각 (NULL=유효, 값 있음=삭제됨)
   * @example "2024-01-01T00:00:00.000Z"
   */
  @DeleteDateColumn({ type: 'timestamptz' })
  deleted_at: Date | null;

  // =====================================================================
  // 관계 정의
  // =====================================================================

  /**
   * 소유 파트너 (N:1)
   */
  @ManyToOne(() => Partner, (partner) => partner.settings, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;

  // =====================================================================
  // 비즈니스 로직 메서드
  // =====================================================================

  /**
   * 설정 값을 문자열로 반환
   * @returns {string} 설정 값 문자열
   */
  getValueAsString(): string {
    if (typeof this.setting_value === 'string') {
      return this.setting_value;
    }
    return JSON.stringify(this.setting_value);
  }

  /**
   * 설정 값을 객체로 반환
   * @returns {any} 설정 값 객체
   */
  getValueAsObject(): any {
    if (typeof this.setting_value === 'string') {
      try {
        return JSON.parse(this.setting_value);
      } catch {
        return this.setting_value;
      }
    }
    return this.setting_value;
  }

  /**
   * 설정 값을 숫자로 반환
   * @returns {number | null} 설정 값 숫자
   */
  getValueAsNumber(): number | null {
    const value = this.getValueAsString();
    const num = Number(value);
    return isNaN(num) ? null : num;
  }

  /**
   * 설정 값을 불린으로 반환
   * @returns {boolean | null} 설정 값 불린
   */
  getValueAsBoolean(): boolean | null {
    const value = this.getValueAsString().toLowerCase();
    if (value === 'true') return true;
    if (value === 'false') return false;
    return null;
  }

  /**
   * 설정 값을 배열로 반환
   * @returns {any[] | null} 설정 값 배열
   */
  getValueAsArray(): any[] | null {
    const obj = this.getValueAsObject();
    return Array.isArray(obj) ? obj : null;
  }

  /**
   * 설정 값 업데이트
   * @param {any} value - 새로운 설정 값
   */
  updateValue(value: any): void {
    this.setting_value = value;
  }

  /**
   * 설정 값이 특정 값과 같은지 확인
   * @param {any} value - 비교할 값
   * @returns {boolean} 값 일치 여부
   */
  isValueEqual(value: any): boolean {
    return JSON.stringify(this.setting_value) === JSON.stringify(value);
  }

  // =====================================================================
  // TypeORM 이벤트 (SQL 트리거 대체)
  // =====================================================================

  /**
   * 업데이트 전 자동 실행 (SQL의 set_updated_at 트리거 대체)
   */
  @BeforeUpdate()
  updateTimestamp(): void {
    this.updated_at = new Date();
  }
}
