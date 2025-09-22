// Gateway Admin Controller용 타입 정의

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

export interface UpdateAdminUserRequest {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  permissions?: string;
  is_active?: boolean;
}

export interface CreateSystemConfigRequest {
  config_key: string;
  category: string;
  config_value: string;
  description?: string;
  value_type?: string;
  is_encrypted?: boolean;
}

export interface UpdateSystemConfigRequest {
  config_value?: string;
  description?: string;
  is_active?: boolean;
}
