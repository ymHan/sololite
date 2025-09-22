// Admin Service 관련 타입 정의

export interface CreateAdminUserDto {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'VIEWER';
  permissions?: any;
  createdBy: string;
}

export interface UpdateAdminUserDto {
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'VIEWER';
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
  valueType?: 'string' | 'number' | 'boolean' | 'json';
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
  user?: any;
}

export interface GetAdminUserRequest {
  id: string;
}

export interface GetAdminUserResponse {
  success: boolean;
  message: string;
  user?: any;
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
  users: any[];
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
  user?: any;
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
  config?: any;
}

export interface GetSystemConfigRequest {
  config_key: string;
}

export interface GetSystemConfigResponse {
  success: boolean;
  message: string;
  config?: any;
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
  configs: any[];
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
  config?: any;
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
  logs: any[];
  total: number;
}
