import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Partner } from './partner.entity';

/**
 * 파트너 관련 모든 작업에 대한 감사 로그 엔티티
 * 
 * @description
 * - 파트너 관련 모든 작업을 추적하는 감사 로그 엔티티
 * - 변경 전후 값, 수행자, IP 주소 등을 기록
 * - 보안 및 규정 준수를 위한 필수 로그
 */
@Entity('partner_audit_logs')
@Index(['partner_id']) // 파트너별 감사 로그 조회 최적화
@Index(['action']) // 작업 유형별 감사 로그 조회 최적화
@Index(['actor_id']) // 수행자별 감사 로그 조회 최적화
@Index(['created_at']) // 시간순 감사 로그 조회 최적화
export class PartnerAuditLog {
  /**
   * 감사 로그 고유 식별자 (UUID)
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
   * 수행된 작업 (예: created, updated, deleted, api_key_rotated)
   * @example "created", "updated", "deleted", "api_key_rotated", "permission_changed"
   */
  @Column({ type: 'varchar', length: 100, nullable: false })
  action: string;

  /**
   * 작업 수행자 ID (user/admin UUID)
   * @example "550e8400-e29b-41d4-a716-446655440002"
   */
  @Column({ type: 'uuid', nullable: true })
  actor_id: string | null;

  /**
   * 변경 전 값들 (JSON 형태로 저장)
   * @example '{"name": "Old Name", "is_active": true}'
   */
  @Column({ type: 'jsonb', nullable: true })
  old_values: any;

  /**
   * 변경 후 값들 (JSON 형태로 저장)
   * @example '{"name": "New Name", "is_active": false}'
   */
  @Column({ type: 'jsonb', nullable: true })
  new_values: any;

  /**
   * 작업 수행 IP 주소
   * @example "192.168.1.100", "10.0.0.1"
   */
  @Column({ type: 'inet', nullable: true })
  ip_address: string | null;

  /**
   * 사용자 에이전트 정보
   * @example "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
   */
  @Column({ type: 'text', nullable: true })
  user_agent: string | null;

  /**
   * 작업 수행 시각
   * @example "2024-01-01T00:00:00.000Z"
   */
  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  // =====================================================================
  // 관계 정의
  // =====================================================================

  /**
   * 관련 파트너 (N:1)
   */
  @ManyToOne(() => Partner, (partner) => partner.audit_logs, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;

  // =====================================================================
  // 비즈니스 로직 메서드
  // =====================================================================

  /**
   * 변경 전 값을 객체로 반환
   * @returns {any} 변경 전 값 객체
   */
  getOldValues(): any {
    return this.old_values || {};
  }

  /**
   * 변경 후 값을 객체로 반환
   * @returns {any} 변경 후 값 객체
   */
  getNewValues(): any {
    return this.new_values || {};
  }

  /**
   * 변경된 필드 목록 반환
   * @returns {string[]} 변경된 필드 목록
   */
  getChangedFields(): string[] {
    const oldValues = this.getOldValues();
    const newValues = this.getNewValues();
    
    const changedFields: string[] = [];
    
    // 새로 추가된 필드
    Object.keys(newValues).forEach(key => {
      if (!(key in oldValues)) {
        changedFields.push(key);
      }
    });
    
    // 변경된 필드
    Object.keys(oldValues).forEach(key => {
      if (key in newValues && oldValues[key] !== newValues[key]) {
        changedFields.push(key);
      }
    });
    
    return changedFields;
  }

  /**
   * 특정 필드가 변경되었는지 확인
   * @param {string} field - 확인할 필드명
   * @returns {boolean} 필드 변경 여부
   */
  isFieldChanged(field: string): boolean {
    const oldValues = this.getOldValues();
    const newValues = this.getNewValues();
    
    return oldValues[field] !== newValues[field];
  }

  /**
   * 특정 필드의 변경 전 값 반환
   * @param {string} field - 필드명
   * @returns {any} 변경 전 값
   */
  getOldValue(field: string): any {
    return this.getOldValues()[field];
  }

  /**
   * 특정 필드의 변경 후 값 반환
   * @param {string} field - 필드명
   * @returns {any} 변경 후 값
   */
  getNewValue(field: string): any {
    return this.getNewValues()[field];
  }

  /**
   * 작업이 생성 작업인지 확인
   * @returns {boolean} 생성 작업 여부
   */
  isCreateAction(): boolean {
    return this.action === 'created';
  }

  /**
   * 작업이 수정 작업인지 확인
   * @returns {boolean} 수정 작업 여부
   */
  isUpdateAction(): boolean {
    return this.action === 'updated';
  }

  /**
   * 작업이 삭제 작업인지 확인
   * @returns {boolean} 삭제 작업 여부
   */
  isDeleteAction(): boolean {
    return this.action === 'deleted';
  }

  /**
   * 작업이 API Key 관련 작업인지 확인
   * @returns {boolean} API Key 관련 작업 여부
   */
  isApiKeyAction(): boolean {
    return this.action.includes('api_key');
  }

  /**
   * 작업이 권한 관련 작업인지 확인
   * @returns {boolean} 권한 관련 작업 여부
   */
  isPermissionAction(): boolean {
    return this.action.includes('permission');
  }

  /**
   * 작업이 설정 관련 작업인지 확인
   * @returns {boolean} 설정 관련 작업 여부
   */
  isSettingAction(): boolean {
    return this.action.includes('setting');
  }

  /**
   * 작업이 사용량 관련 작업인지 확인
   * @returns {boolean} 사용량 관련 작업 여부
   */
  isUsageAction(): boolean {
    return this.action.includes('usage');
  }

  /**
   * 작업이 특정 시간 범위 내에 수행되었는지 확인
   * @param {Date} startDate - 시작 날짜
   * @param {Date} endDate - 종료 날짜
   * @returns {boolean} 시간 범위 내 여부
   */
  isWithinDateRange(startDate: Date, endDate: Date): boolean {
    return this.created_at >= startDate && this.created_at <= endDate;
  }

  /**
   * 작업이 특정 IP 주소에서 수행되었는지 확인
   * @param {string} ip - 확인할 IP 주소
   * @returns {boolean} IP 주소 일치 여부
   */
  isFromIp(ip: string): boolean {
    return this.ip_address === ip;
  }

  /**
   * 작업이 특정 사용자에 의해 수행되었는지 확인
   * @param {string} userId - 확인할 사용자 ID
   * @returns {boolean} 사용자 일치 여부
   */
  isByUser(userId: string): boolean {
    return this.actor_id === userId;
  }

  /**
   * 감사 로그 요약 정보 반환
   * @returns {object} 요약 정보
   */
  getSummary(): {
    action: string;
    changedFields: string[];
    actorId: string | null;
    ipAddress: string | null;
    createdAt: Date;
  } {
    return {
      action: this.action,
      changedFields: this.getChangedFields(),
      actorId: this.actor_id,
      ipAddress: this.ip_address,
      createdAt: this.created_at,
    };
  }
}
