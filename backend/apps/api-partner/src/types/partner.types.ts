// Partner Service 관련 타입 정의

export interface CreatePartnerDto {
  name: string;
  description?: string;
  type: 'ORGANIZATION' | 'INDIVIDUAL' | 'SYSTEM';
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  website?: string;
  settings?: string; // JSON string
  createdBy: string;
}

export interface UpdatePartnerDto {
  name?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING';
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  website?: string;
  settings?: string; // JSON string
}

export interface ListPartnersDto {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING';
  type?: 'ORGANIZATION' | 'INDIVIDUAL' | 'SYSTEM';
}

export interface CreatePartnerSettingDto {
  key: string;
  value: string;
  description?: string;
}

export interface CreatePartnerPermissionDto {
  resource: string;
  action: string;
  conditions?: string; // JSON string
}

export interface ListPartnerSettingsDto {
  page?: number;
  limit?: number;
}

export interface ListPartnerPermissionsDto {
  page?: number;
  limit?: number;
}

export interface ListAuditLogsDto {
  page?: number;
  limit?: number;
  action?: string;
  startDate?: string;
  endDate?: string;
}

// gRPC Request/Response Types
export interface CreatePartnerRequest {
  name: string;
  description?: string;
  type: number;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website?: string;
  settings?: string;
  created_by: string;
}

export interface CreatePartnerResponse {
  success: boolean;
  message: string;
  partner?: any;
}

export interface GetPartnerRequest {
  id: string;
}

export interface GetPartnerResponse {
  success: boolean;
  message: string;
  partner?: any;
}

export interface ListPartnersRequest {
  page?: number;
  limit?: number;
  search?: string;
  status?: number;
  type?: number;
}

export interface ListPartnersResponse {
  success: boolean;
  message: string;
  partners: any[];
  total: number;
}

export interface UpdatePartnerRequest {
  id: string;
  name?: string;
  description?: string;
  status?: number;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website?: string;
  settings?: string;
}

export interface UpdatePartnerResponse {
  success: boolean;
  message: string;
  partner?: any;
}

export interface DeletePartnerRequest {
  id: string;
}

export interface DeletePartnerResponse {
  success: boolean;
  message: string;
}

export interface CreatePartnerSettingRequest {
  partner_id: string;
  key: string;
  value: string;
  description?: string;
}

export interface CreatePartnerSettingResponse {
  success: boolean;
  message: string;
  setting?: any;
}

export interface ListPartnerSettingsRequest {
  partner_id: string;
  page?: number;
  limit?: number;
}

export interface ListPartnerSettingsResponse {
  success: boolean;
  message: string;
  settings: any[];
  total: number;
}

export interface CreatePartnerPermissionRequest {
  partner_id: string;
  resource: string;
  action: string;
  conditions?: string;
}

export interface CreatePartnerPermissionResponse {
  success: boolean;
  message: string;
  permission?: any;
}

export interface ListPartnerPermissionsRequest {
  partner_id: string;
  page?: number;
  limit?: number;
}

export interface ListPartnerPermissionsResponse {
  success: boolean;
  message: string;
  permissions: any[];
  total: number;
}

export interface GetPartnerUsageRequest {
  partner_id: string;
  resource?: string;
  period?: string;
}

export interface GetPartnerUsageResponse {
  success: boolean;
  message: string;
  usage?: any;
}

export interface ValidateApiKeyRequest {
  api_key: string;
}

export interface ValidateApiKeyResponse {
  success: boolean;
  message: string;
  partner?: any;
  permissions: any[];
}

export interface ListAuditLogsRequest {
  partner_id: string;
  page?: number;
  limit?: number;
  action?: string;
  start_date?: string;
  end_date?: string;
}

export interface ListAuditLogsResponse {
  success: boolean;
  message: string;
  logs: any[];
  total: number;
}
