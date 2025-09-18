import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  Index,
  BeforeUpdate,
} from 'typeorm';
import { PartnerSetting } from './partner-setting.entity';
import { PartnerPermission } from './partner-permission.entity';
import { PartnerUsage } from './partner-usage.entity';
import { PartnerAuditLog } from './partner-audit-log.entity';

/**
 * 파트너(기관/업체) 기본 정보 및 API Key 관리 엔티티
 * 
 * @description
 * - 파트너의 기본 정보와 API Key를 관리하는 핵심 엔티티
 * - 다른 서비스에서 파트너 정보를 조회할 때 사용
 * - API Key를 통한 인증 및 권한 확인에 사용
 */
@Entity('partners')
@Index(['name']) // 이름 검색 최적화
@Index(['api_key_expires_at']) // API Key 만료일 기반 조회 최적화
@Index(['is_active']) // 활성/비활성 상태 조회 최적화
@Index(['deleted_at']) // soft delete 조회 최적화
export class Partner {
  /**
   * 파트너 고유 식별자 (UUID)
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * 파트너명 (기관/회사명)
   * @example "축구클럽 A", "방송사 B", "교육기관 C"
   */
  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  /**
   * 파트너 API Key (인증용, 고정 길이 64자)
   * @example "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4"
   */
  @Column({ type: 'char', length: 64, nullable: false, unique: true })
  api_key: string;

  /**
   * API Key 만료 시각 (NULL=만료 없음)
   * @example "2024-12-31T23:59:59.000Z"
   */
  @Column({ type: 'timestamptz', nullable: true })
  api_key_expires_at: Date | null;

  /**
   * 활성 여부 (TRUE=사용 가능, FALSE=비활성화)
   * @example true
   */
  @Column({ type: 'boolean', nullable: false, default: true })
  is_active: boolean;

  /**
   * 생성자 ID (user/admin UUID)
   * @example "550e8400-e29b-41d4-a716-446655440001"
   */
  @Column({ type: 'uuid', nullable: true })
  created_by: string | null;

  /**
   * 마지막 수정자 ID
   * @example "550e8400-e29b-41d4-a716-446655440002"
   */
  @Column({ type: 'uuid', nullable: true })
  updated_by: string | null;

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
   * 파트너 설정 목록 (1:N)
   */
  @OneToMany(() => PartnerSetting, (setting) => setting.partner, {
    cascade: true,
    eager: false,
  })
  settings: PartnerSetting[];

  /**
   * 파트너 권한 목록 (1:N)
   */
  @OneToMany(() => PartnerPermission, (permission) => permission.partner, {
    cascade: true,
    eager: false,
  })
  permissions: PartnerPermission[];

  /**
   * 파트너 사용량 목록 (1:N)
   */
  @OneToMany(() => PartnerUsage, (usage) => usage.partner, {
    cascade: true,
    eager: false,
  })
  usage: PartnerUsage[];

  /**
   * 파트너 감사 로그 목록 (1:N)
   */
  @OneToMany(() => PartnerAuditLog, (auditLog) => auditLog.partner, {
    cascade: true,
    eager: false,
  })
  audit_logs: PartnerAuditLog[];

  // =====================================================================
  // 비즈니스 로직 메서드
  // =====================================================================

  /**
   * API Key가 유효한지 확인
   * @returns {boolean} API Key 유효성
   */
  isApiKeyValid(): boolean {
    if (!this.is_active || this.deleted_at) {
      return false;
    }

    if (this.api_key_expires_at) {
      return new Date() < this.api_key_expires_at;
    }

    return true; // 만료일이 없으면 영구 유효
  }

  /**
   * API Key가 만료되었는지 확인
   * @returns {boolean} API Key 만료 여부
   */
  isApiKeyExpired(): boolean {
    if (!this.api_key_expires_at) {
      return false; // 만료일이 없으면 만료되지 않음
    }

    return new Date() >= this.api_key_expires_at;
  }

  /**
   * 파트너가 활성 상태인지 확인
   * @returns {boolean} 활성 상태 여부
   */
  isActive(): boolean {
    return this.is_active && !this.deleted_at;
  }

  /**
   * 파트너를 비활성화
   * @param {string} updatedBy - 수정자 ID
   */
  deactivate(updatedBy: string): void {
    this.is_active = false;
    this.updated_by = updatedBy;
  }

  /**
   * 파트너를 활성화
   * @param {string} updatedBy - 수정자 ID
   */
  activate(updatedBy: string): void {
    this.is_active = true;
    this.updated_by = updatedBy;
  }

  /**
   * API Key 만료일 설정
   * @param {Date} expiresAt - 만료 시각
   * @param {string} updatedBy - 수정자 ID
   */
  setApiKeyExpiration(expiresAt: Date, updatedBy: string): void {
    this.api_key_expires_at = expiresAt;
    this.updated_by = updatedBy;
  }

  /**
   * API Key 만료일 제거 (영구 유효)
   * @param {string} updatedBy - 수정자 ID
   */
  removeApiKeyExpiration(updatedBy: string): void {
    this.api_key_expires_at = null;
    this.updated_by = updatedBy;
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