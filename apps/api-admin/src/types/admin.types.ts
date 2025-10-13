// Admin Service 관련 타입 정의

// Type definitions
export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'VIEWER';
export type ConfigValueType = 'string' | 'number' | 'boolean' | 'json';

// Proto Message Types
export interface AdminUserProto {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  permissions?: any;
  last_login_at?: string;
  last_login_ip?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string;
}

export interface SystemConfigProto {
  id: string;
  config_key: string;
  category: string;
  config_value: string;
  description?: string;
  value_type: string;
  is_encrypted: boolean;
  is_active: boolean;
  version: number;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuditLogProto {
  id: string;
  user_id: string;
  username: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  old_values?: string;
  new_values?: string;
  ip_address: string;
  user_agent?: string;
  description?: string;
  is_success: boolean;
  error_message?: string;
  created_at?: string;
}

export interface CreateAdminUserDto {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: AdminRole;
  permissions?: any;
  createdBy: string;
}

export interface UpdateAdminUserDto {
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: AdminRole;
  permissions?: any;
  isActive?: boolean;
}

export interface ListAdminUsersDto {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  isActive?: boolean;
}

export interface CreateSystemConfigDto {
  configKey: string;
  category: string;
  configValue: string;
  description?: string;
  valueType?: ConfigValueType;
  isEncrypted?: boolean;
}

export interface UpdateSystemConfigDto {
  configValue?: string;
  description?: string;
  isActive?: boolean;
}

export interface ListSystemConfigsDto {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
}

export interface ListAuditLogsDto {
  page?: number;
  limit?: number;
  userId?: string;
  action?: string;
  resourceType?: string;
  startDate?: string;
  endDate?: string;
}

// gRPC Request/Response Types
export interface CreateAdminUserRequest {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: string;
  permissions?: string;
  created_by: string;
}

export interface CreateAdminUserResponse {
  success: boolean;
  message: string;
  user?: AdminUserProto;
}

export interface GetAdminUserRequest {
  id: string;
}

export interface GetAdminUserResponse {
  success: boolean;
  message: string;
  user?: AdminUserProto;
}

export interface ListAdminUsersRequest {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  is_active?: boolean;
}

export interface ListAdminUsersResponse {
  success: boolean;
  message: string;
  users: AdminUserProto[];
  total: number;
}

export interface UpdateAdminUserRequest {
  id: string;
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  permissions?: string;
  is_active?: boolean;
}

export interface UpdateAdminUserResponse {
  success: boolean;
  message: string;
  user?: AdminUserProto;
}

export interface DeleteAdminUserRequest {
  id: string;
}

export interface DeleteAdminUserResponse {
  success: boolean;
  message: string;
}

export interface CreateSystemConfigRequest {
  config_key: string;
  category: string;
  config_value: string;
  description?: string;
  value_type?: string;
  is_encrypted?: boolean;
}

export interface CreateSystemConfigResponse {
  success: boolean;
  message: string;
  config?: SystemConfigProto;
}

export interface GetSystemConfigRequest {
  config_key: string;
}

export interface GetSystemConfigResponse {
  success: boolean;
  message: string;
  config?: SystemConfigProto;
}

export interface ListSystemConfigsRequest {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
}

export interface ListSystemConfigsResponse {
  success: boolean;
  message: string;
  configs: SystemConfigProto[];
  total: number;
}

export interface UpdateSystemConfigRequest {
  config_key: string;
  config_value?: string;
  description?: string;
  is_active?: boolean;
}

export interface UpdateSystemConfigResponse {
  success: boolean;
  message: string;
  config?: SystemConfigProto;
}

export interface ListAuditLogsRequest {
  page?: number;
  limit?: number;
  user_id?: string;
  action?: string;
  resource_type?: string;
  start_date?: string;
  end_date?: string;
}

export interface ListAuditLogsResponse {
  success: boolean;
  message: string;
  logs: AuditLogProto[];
  total: number;
}
