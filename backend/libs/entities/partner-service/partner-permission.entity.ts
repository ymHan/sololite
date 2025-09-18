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
 * 파트너별 세부 권한 관리 엔티티
 * 
 * @description
 * - 파트너별로 세밀한 권한을 관리하는 엔티티
 * - 권한 키 기반으로 허용/차단 여부를 설정
 * - 파트너별 권한 키는 유일해야 함
 */
@Entity('partner_permissions')
@Index(['partner_id']) // 파트너별 권한 조회 최적화
@Index(['permission_key']) // 권한 키별 조회 최적화
@Index(['is_granted']) // 권한 부여 여부 조회 최적화
@Index(['deleted_at']) // soft delete 조회 최적화
@Unique(['partner_id', 'permission_key']) // 파트너별 권한 키는 유일해야 함
export class PartnerPermission {
  /**
   * 권한 고유 식별자 (UUID)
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
   * 권한 키 (예: video.upload, clip.create, api.unlimited)
   * @example "video.upload", "clip.create", "api.unlimited", "admin.access"
   */
  @Column({ type: 'varchar', length: 100, nullable: false })
  permission_key: string;

  /**
   * 권한 부여 여부 (TRUE=허용, FALSE=차단)
   * @example true
   */
  @Column({ type: 'boolean', nullable: false, default: true })
  is_granted: boolean;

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
  @ManyToOne(() => Partner, (partner) => partner.permissions, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;

  // =====================================================================
  // 비즈니스 로직 메서드
  // =====================================================================

  /**
   * 권한이 허용되었는지 확인
   * @returns {boolean} 권한 허용 여부
   */
  isGranted(): boolean {
    return this.is_granted && !this.deleted_at;
  }

  /**
   * 권한이 차단되었는지 확인
   * @returns {boolean} 권한 차단 여부
   */
  isDenied(): boolean {
    return !this.is_granted || !!this.deleted_at;
  }

  /**
   * 권한 허용
   */
  grant(): void {
    this.is_granted = true;
  }

  /**
   * 권한 차단
   */
  deny(): void {
    this.is_granted = false;
  }

  /**
   * 권한 토글 (허용 ↔ 차단)
   */
  toggle(): void {
    this.is_granted = !this.is_granted;
  }

  /**
   * 권한 키가 특정 패턴과 일치하는지 확인
   * @param {string} pattern - 확인할 패턴 (와일드카드 지원)
   * @returns {boolean} 패턴 일치 여부
   */
  matchesPattern(pattern: string): boolean {
    // 간단한 와일드카드 매칭 (* 지원)
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    return regex.test(this.permission_key);
  }

  /**
   * 권한 키가 특정 서비스와 관련된지 확인
   * @param {string} service - 서비스명 (예: video, clip, api)
   * @returns {boolean} 서비스 관련 여부
   */
  isRelatedToService(service: string): boolean {
    return this.permission_key.startsWith(`${service}.`);
  }

  /**
   * 권한 키가 특정 액션과 관련된지 확인
   * @param {string} action - 액션명 (예: upload, create, delete)
   * @returns {boolean} 액션 관련 여부
   */
  isRelatedToAction(action: string): boolean {
    return this.permission_key.endsWith(`.${action}`);
  }

  /**
   * 권한 키에서 서비스명 추출
   * @returns {string} 서비스명
   */
  getService(): string {
    const parts = this.permission_key.split('.');
    return parts[0] || '';
  }

  /**
   * 권한 키에서 액션명 추출
   * @returns {string} 액션명
   */
  getAction(): string {
    const parts = this.permission_key.split('.');
    return parts[parts.length - 1] || '';
  }

  /**
   * 권한 키에서 리소스명 추출
   * @returns {string} 리소스명
   */
  getResource(): string {
    const parts = this.permission_key.split('.');
    return parts.length > 2 ? parts.slice(1, -1).join('.') : '';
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
