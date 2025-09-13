/**
 * Partner Service DTOs
 * Solo Lite - 파트너/기관 관리 서비스 DTO 모음
 * 
 * @description
 * - 파트너 서비스에서 사용하는 모든 DTO를 export
 * - 유효성 검증 및 Swagger 문서화 지원
 * - 완전한 MSA 아키텍처를 위한 독립적인 DTO 구조
 */

// 파트너 기본 관리 DTOs
export * from './create-partner.dto';

// 파트너 설정 관리 DTOs
export * from './partner-setting.dto';

// 파트너 권한 관리 DTOs
export * from './partner-permission.dto';

// 파트너 사용량 관리 DTOs
export * from './partner-usage.dto';

// 파트너 감사 로그 관리 DTOs
export * from './partner-audit-log.dto';

// DTO 타입 정의
export type PartnerDtoType = 
  | 'CreatePartnerDto'
  | 'UpdatePartnerDto'
  | 'DeletePartnerDto'
  | 'ListPartnersDto'
  | 'SetPartnerSettingDto'
  | 'GetPartnerSettingsDto'
  | 'DeletePartnerSettingDto'
  | 'PartnerSettingResponseDto'
  | 'SetPartnerPermissionDto'
  | 'GetPartnerPermissionsDto'
  | 'DeletePartnerPermissionDto'
  | 'PartnerPermissionResponseDto'
  | 'IncrementPartnerUsageDto'
  | 'GetPartnerUsageDto'
  | 'DecrementPartnerUsageDto'
  | 'PartnerUsageResponseDto'
  | 'ListPartnerUsageDto'
  | 'GetPartnerAuditLogsDto'
  | 'PartnerAuditLogResponseDto'
  | 'CreateAuditLogDto'
  | 'AuditLogSummaryDto';

// DTO 메타데이터
export const PARTNER_DTOS = {
  // 파트너 기본 관리
  CreatePartnerDto: 'create-partner.dto',
  UpdatePartnerDto: 'create-partner.dto',
  DeletePartnerDto: 'create-partner.dto',
  ListPartnersDto: 'create-partner.dto',
  
  // 파트너 설정 관리
  SetPartnerSettingDto: 'partner-setting.dto',
  GetPartnerSettingsDto: 'partner-setting.dto',
  DeletePartnerSettingDto: 'partner-setting.dto',
  PartnerSettingResponseDto: 'partner-setting.dto',
  
  // 파트너 권한 관리
  SetPartnerPermissionDto: 'partner-permission.dto',
  GetPartnerPermissionsDto: 'partner-permission.dto',
  DeletePartnerPermissionDto: 'partner-permission.dto',
  PartnerPermissionResponseDto: 'partner-permission.dto',
  
  // 파트너 사용량 관리
  IncrementPartnerUsageDto: 'partner-usage.dto',
  GetPartnerUsageDto: 'partner-usage.dto',
  DecrementPartnerUsageDto: 'partner-usage.dto',
  PartnerUsageResponseDto: 'partner-usage.dto',
  ListPartnerUsageDto: 'partner-usage.dto',
  
  // 파트너 감사 로그 관리
  GetPartnerAuditLogsDto: 'partner-audit-log.dto',
  PartnerAuditLogResponseDto: 'partner-audit-log.dto',
  CreateAuditLogDto: 'partner-audit-log.dto',
  AuditLogSummaryDto: 'partner-audit-log.dto',
} as const;
