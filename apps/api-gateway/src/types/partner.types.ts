// Gateway Partner Controller용 타입 정의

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

export interface UpdatePartnerRequest {
  name?: string;
  description?: string;
  status?: number;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  website?: string;
  settings?: string;
}

export interface CreatePartnerSettingRequest {
  key: string;
  value: string;
  description?: string;
}

export interface CreatePartnerPermissionRequest {
  resource: string;
  action: string;
  conditions?: string;
}

export interface ValidateApiKeyRequest {
  api_key: string;
}
