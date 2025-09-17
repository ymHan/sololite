// 임시 Mock 프로토 타입 - 실제로는 @libs/proto/auth-service에서 import해야 함
export interface CreateUserRequest {
  partnerId: string;
  email: string;
  phone: string;
  password: string;
  displayName: string;
  isSystem: boolean;
  roleIds: string[];
}

export interface CreateUserResponse {
  id: string;
  partnerId: string;
  email: string;
  phone: string;
  status: string;
  displayName: string;
  isSystem: boolean;
  failedLoginAttempts: number;
  lockedUntil: string;
  passwordChangedAt: string;
  passwordExpiresAt: string;
  lastLoginAt: string;
  lastLoginIp: string;
  mfaEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  roles: string[];
  permissions: string[];
}

export interface GetUserRequest {
  id: string;
}

export interface GetUserResponse extends CreateUserResponse {}

export interface ListUsersRequest {
  page: number;
  limit: number;
  search: string;
  partnerId: string;
  status: string;
  isSystem: boolean;
}

export interface ListUsersResponse {
  users: CreateUserResponse[];
  total: number;
  page: number;
  limit: number;
}

export interface UpdateUserRequest {
  id: string;
  email: string;
  phone: string;
  displayName: string;
  status: string;
  password: string;
  mfaEnabled: boolean;
  passwordExpiresAt: string;
}

export interface UpdateUserResponse extends CreateUserResponse {}

export interface DeleteUserRequest {
  id: string;
}

export interface DeleteUserResponse {
  success: boolean;
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  mfaCode: string;
  ipAddress: string;
  userAgent: string;
  deviceFingerprint: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: CreateUserResponse;
  sessionId: string;
}

export interface LogoutRequest {
  accessToken: string;
  reason: string;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ChangePasswordRequest {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
}

export interface ResetPasswordRequest {
  email: string;
  resetToken: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export interface LockUserRequest {
  userId: string;
  reason: string;
  durationMinutes: number;
}

export interface LockUserResponse {
  success: boolean;
  message: string;
}

export interface UnlockUserRequest {
  userId: string;
  reason: string;
}

export interface UnlockUserResponse {
  success: boolean;
  message: string;
}

// AuthService 인터페이스
export interface AuthServiceController {
  createUser(request: CreateUserRequest): Promise<CreateUserResponse>;
  getUser(request: GetUserRequest): Promise<GetUserResponse>;
  listUsers(request: ListUsersRequest): Promise<ListUsersResponse>;
  updateUser(request: UpdateUserRequest): Promise<UpdateUserResponse>;
  deleteUser(request: DeleteUserRequest): Promise<DeleteUserResponse>;
  login(request: LoginRequest): Promise<LoginResponse>;
  logout(request: LogoutRequest): Promise<LogoutResponse>;
  refreshToken(request: RefreshTokenRequest): Promise<RefreshTokenResponse>;
  changePassword(request: ChangePasswordRequest): Promise<ChangePasswordResponse>;
  resetPassword(request: ResetPasswordRequest): Promise<ResetPasswordResponse>;
  lockUser(request: LockUserRequest): Promise<LockUserResponse>;
  unlockUser(request: UnlockUserRequest): Promise<UnlockUserResponse>;
}

// User 타입
export interface User extends CreateUserResponse {}
