export * from './partner.entity';
export * from './partner-setting.entity';
export * from './partner-permission.entity';
export * from './partner-usage.entity';
export * from './partner-audit-log.entity';

// ENUM exports
export { PartnerType, PartnerStatus } from './partner.entity';

// TypeORM Entity aliases for easier import
export { Partner as PartnerEntity } from './partner.entity';
export { PartnerSetting as PartnerSettingEntity } from './partner-setting.entity';
export { PartnerPermission as PartnerPermissionEntity } from './partner-permission.entity';
export { PartnerUsage as PartnerUsageEntity } from './partner-usage.entity';
export { PartnerAuditLog as PartnerAuditLogEntity } from './partner-audit-log.entity';