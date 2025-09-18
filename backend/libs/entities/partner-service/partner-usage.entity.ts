import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
  BeforeUpdate,
} from 'typeorm';
import { Partner } from './partner.entity';

/**
 * 파트너별 사용량 추적 엔티티 (월별)
 * 
 * @description
 * - 파트너별로 월별 사용량을 추적하는 엔티티
 * - 비디오 수, 스토리지 사용량, API 호출 수 등을 집계
 * - 파트너별 월별 사용량은 유일해야 함
 */
@Entity('partner_usage')
@Index(['partner_id']) // 파트너별 사용량 조회 최적화
@Index(['month']) // 월별 사용량 조회 최적화
@Index(['partner_id', 'month']) // 파트너별 월별 사용량 조회 최적화
@Unique(['partner_id', 'month']) // 파트너별 월별 사용량은 유일해야 함
export class PartnerUsage {
  /**
   * 사용량 고유 식별자 (UUID)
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
   * 추적 월 (YYYY-MM-01 형식)
   * @example "2024-01-01"
   */
  @Column({ type: 'date', nullable: false })
  month: Date;

  /**
   * 비디오 업로드 수
   * @example 150
   */
  @Column({ type: 'integer', nullable: false, default: 0 })
  video_count: number;

  /**
   * 사용 스토리지 (GB)
   * @example 1024.50
   */
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false, default: 0 })
  storage_gb: number;

  /**
   * API 호출 수
   * @example 5000
   */
  @Column({ type: 'integer', nullable: false, default: 0 })
  api_calls_count: number;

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

  // =====================================================================
  // 관계 정의
  // =====================================================================

  /**
   * 소유 파트너 (N:1)
   */
  @ManyToOne(() => Partner, (partner) => partner.usage, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;

  // =====================================================================
  // 비즈니스 로직 메서드
  // =====================================================================

  /**
   * 비디오 수 증가
   * @param {number} count - 증가할 비디오 수
   */
  incrementVideoCount(count: number = 1): void {
    this.video_count += count;
  }

  /**
   * 스토리지 사용량 증가
   * @param {number} gb - 증가할 스토리지 용량 (GB)
   */
  incrementStorage(gb: number): void {
    this.storage_gb += gb;
  }

  /**
   * API 호출 수 증가
   * @param {number} count - 증가할 API 호출 수
   */
  incrementApiCalls(count: number = 1): void {
    this.api_calls_count += count;
  }

  /**
   * 모든 사용량 증가
   * @param {number} videoCount - 증가할 비디오 수
   * @param {number} storageGb - 증가할 스토리지 용량 (GB)
   * @param {number} apiCallsCount - 증가할 API 호출 수
   */
  incrementAll(videoCount: number = 0, storageGb: number = 0, apiCallsCount: number = 0): void {
    this.incrementVideoCount(videoCount);
    this.incrementStorage(storageGb);
    this.incrementApiCalls(apiCallsCount);
  }

  /**
   * 비디오 수 감소
   * @param {number} count - 감소할 비디오 수
   */
  decrementVideoCount(count: number = 1): void {
    this.video_count = Math.max(0, this.video_count - count);
  }

  /**
   * 스토리지 사용량 감소
   * @param {number} gb - 감소할 스토리지 용량 (GB)
   */
  decrementStorage(gb: number): void {
    this.storage_gb = Math.max(0, this.storage_gb - gb);
  }

  /**
   * API 호출 수 감소
   * @param {number} count - 감소할 API 호출 수
   */
  decrementApiCalls(count: number = 1): void {
    this.api_calls_count = Math.max(0, this.api_calls_count - count);
  }

  /**
   * 모든 사용량 감소
   * @param {number} videoCount - 감소할 비디오 수
   * @param {number} storageGb - 감소할 스토리지 용량 (GB)
   * @param {number} apiCallsCount - 감소할 API 호출 수
   */
  decrementAll(videoCount: number = 0, storageGb: number = 0, apiCallsCount: number = 0): void {
    this.decrementVideoCount(videoCount);
    this.decrementStorage(storageGb);
    this.decrementApiCalls(apiCallsCount);
  }

  /**
   * 사용량 초기화
   */
  reset(): void {
    this.video_count = 0;
    this.storage_gb = 0;
    this.api_calls_count = 0;
  }

  /**
   * 총 사용량 계산 (가중치 적용)
   * @param {number} videoWeight - 비디오 수 가중치
   * @param {number} storageWeight - 스토리지 가중치
   * @param {number} apiCallsWeight - API 호출 수 가중치
   * @returns {number} 총 사용량 점수
   */
  calculateTotalUsage(videoWeight: number = 1, storageWeight: number = 1, apiCallsWeight: number = 1): number {
    return (
      this.video_count * videoWeight +
      this.storage_gb * storageWeight +
      this.api_calls_count * apiCallsWeight
    );
  }

  /**
   * 사용량이 특정 임계값을 초과했는지 확인
   * @param {number} videoLimit - 비디오 수 임계값
   * @param {number} storageLimit - 스토리지 임계값 (GB)
   * @param {number} apiCallsLimit - API 호출 수 임계값
   * @returns {boolean} 임계값 초과 여부
   */
  exceedsLimits(videoLimit: number, storageLimit: number, apiCallsLimit: number): boolean {
    return (
      this.video_count > videoLimit ||
      this.storage_gb > storageLimit ||
      this.api_calls_count > apiCallsLimit
    );
  }

  /**
   * 월 정보를 문자열로 반환
   * @returns {string} 월 정보 (YYYY-MM 형식)
   */
  getMonthString(): string {
    return this.month.toISOString().substring(0, 7); // YYYY-MM
  }

  /**
   * 월 정보를 년도와 월로 분리
   * @returns {{year: number, month: number}} 년도와 월
   */
  getYearMonth(): { year: number; month: number } {
    const year = this.month.getFullYear();
    const month = this.month.getMonth() + 1; // 0-based to 1-based
    return { year, month };
  }

  /**
   * 현재 월인지 확인
   * @returns {boolean} 현재 월 여부
   */
  isCurrentMonth(): boolean {
    const now = new Date();
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return this.month.getTime() === currentMonth.getTime();
  }

  /**
   * 이전 월인지 확인
   * @returns {boolean} 이전 월 여부
   */
  isPreviousMonth(): boolean {
    const now = new Date();
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return this.month.getTime() === previousMonth.getTime();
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
