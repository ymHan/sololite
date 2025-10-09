// Partner Service 관련 타입 정의
import { PartnerType, PartnerStatus } from '../dto/partner.dto';

// DTO Types
export type CreatePartnerDto = {
  name: string;
  description?: string;
  type: PartnerType;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  website?: string;
  city?: string;
  country?: string;
  status?: PartnerStatus;
  settings?: string; // JSON string
  createdBy?: string;
  apiKey?: string;
};

export type UpdatePartnerDto = {
  id: string;
  name?: string;
  description?: string;
  status?: PartnerStatus;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  website?: string;
  city?: string;
  country?: string;
  settings?: string; // JSON string
};

export type ListPartnersDto = {
  page?: number;
  limit?: number;
  search?: string;
  status?: PartnerStatus;
  type?: PartnerType;
};

export type CreatePartnerSettingDto = {
  key: string;
  value: string;
  description?: string;
};

export type CreatePartnerPermissionDto = {
  resource: string;
  action: string;
  conditions?: string; // JSON string
};

export type ListPartnerSettingsDto = {
  page?: number;
  limit?: number;
};

export type ListPartnerPermissionsDto = {
  page?: number;
  limit?: number;
};

export type ListAuditLogsDto = {
  page?: number;
  limit?: number;
  action?: string;
  startDate?: string;
  endDate?: string;
};

// gRPC Request/Response Types
export type CreatePartnerRequest = {
  name: string;
  description?: string;
  type: PartnerType;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website?: string;
  city?: string;
  country?: string;
  settings?: string;
  created_by?: string;
  api_key?: string;
};

export type CreatePartnerResponse = {
  success: boolean;
  message: string;
  partner?: any;
};

export type GetPartnerRequest = {
  id: string;
};

export type GetPartnerResponse = {
  success: boolean;
  message: string;
  partner?: any;
};

export type ListPartnersRequest = {
  page?: number;
  limit?: number;
  search?: string;
  status?: number;
  type?: number;
};

export type ListPartnersResponse = {
  success: boolean;
  message: string;
  partners: any[];
  total: number;
};

export type UpdatePartnerRequest = {
  id: string;
  name?: string;
  description?: string;
  status?: number;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website?: string;
  settings?: string;
};

export type UpdatePartnerResponse = {
  success: boolean;
  message: string;
  partner?: any;
};

export type DeletePartnerRequest = {
  id: string;
};

export type DeletePartnerResponse = {
  success: boolean;
  message: string;
};

export type CreatePartnerSettingRequest = {
  partner_id: string;
  key: string;
  value: string;
  description?: string;
};

export type CreatePartnerSettingResponse = {
  success: boolean;
  message: string;
  setting?: any;
};

export type ListPartnerSettingsRequest = {
  partner_id: string;
  page?: number;
  limit?: number;
};

export type ListPartnerSettingsResponse = {
  success: boolean;
  message: string;
  settings: any[];
  total: number;
};

export type CreatePartnerPermissionRequest = {
  partner_id: string;
  resource: string;
  action: string;
  conditions?: string;
};

export type CreatePartnerPermissionResponse = {
  success: boolean;
  message: string;
  permission?: any;
};

export type ListPartnerPermissionsRequest = {
  partner_id: string;
  page?: number;
  limit?: number;
};

export type ListPartnerPermissionsResponse = {
  success: boolean;
  message: string;
  permissions: any[];
  total: number;
};

export type GetPartnerUsageRequest = {
  partner_id: string;
  resource?: string;
  period?: string;
};

export type GetPartnerUsageResponse = {
  success: boolean;
  message: string;
  usage?: any;
};

export type ValidateApiKeyRequest = {
  api_key: string;
};

export type ValidateApiKeyResponse = {
  success: boolean;
  message: string;
  partner?: any;
  permissions: any[];
};

export type ListAuditLogsRequest = {
  partner_id: string;
  page?: number;
  limit?: number;
  action?: string;
  start_date?: string;
  end_date?: string;
};

export type ListAuditLogsResponse = {
  success: boolean;
  message: string;
  logs: any[];
  total: number;
};