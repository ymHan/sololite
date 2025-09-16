/**
 * Partner Service Entities
 * Solo Lite - 파트너/기관 관리 서비스 엔티티 모음
 * 
 * @description
 * - 파트너 서비스에서 사용하는 모든 엔티티를 export
 * - TypeORM을 사용한 데이터베이스 매핑
 * - 완전한 MSA 아키텍처를 위한 독립적인 엔티티 구조
 */

export { Partner } from './partner.entity';
export { PartnerSetting } from './partner-setting.entity';
export { PartnerPermission } from './partner-permission.entity';
export { PartnerUsage } from './partner-usage.entity';
export { PartnerAuditLog } from './partner-audit-log.entity';

// 엔티티 타입 정의
export type PartnerEntityType = 
  | 'Partner'
  | 'PartnerSetting'
  | 'PartnerPermission'
  | 'PartnerUsage'
  | 'PartnerAuditLog';

// 엔티티 메타데이터
export const PARTNER_ENTITIES = {
  Partner: 'partners',
  PartnerSetting: 'partner_settings',
  PartnerPermission: 'partner_permissions',
  PartnerUsage: 'partner_usage',
  PartnerAuditLog: 'partner_audit_logs',
} as const;

// 엔티티 관계 정보
export const PARTNER_ENTITY_RELATIONS = {
  Partner: ['settings', 'permissions', 'usage', 'audit_logs'],
  PartnerSetting: ['partner'],
  PartnerPermission: ['partner'],
  PartnerUsage: ['partner'],
  PartnerAuditLog: ['partner'],
} as const;