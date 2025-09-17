import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import {
  AuthService,
  CreateUserRequest,
  CreateUserResponse,
  GetUserRequest,
  GetUserResponse,
  ListUsersRequest,
  ListUsersResponse,
  UpdateUserRequest,
  UpdateUserResponse,
  DeleteUserRequest,
  DeleteUserResponse,
  LoginRequest,
  LoginResponse,
  LogoutRequest,
  LogoutResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  LockUserRequest,
  LockUserResponse,
  UnlockUserRequest,
  UnlockUserResponse,
} from '../proto/auth.proto';
import { UserService } from '../services/user.service';
import { AuthService as AuthBusinessService } from '../services/auth.service';
import { CreateUserDto, UpdateUserDto, UserListDto, LoginDto, RefreshTokenDto, LogoutDto, ChangePasswordDto, ResetPasswordDto, LockUserDto, UnlockUserDto } from '../dto/user.dto';

@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthBusinessService,
  ) {}

  // =====================================================================
  // 사용자 관리
  // =====================================================================

  @GrpcMethod('AuthService', 'CreateUser')
  async createUser(request: CreateUserRequest): Promise<CreateUserResponse> {
    this.logger.debug(`Creating user: ${request.email}`);

    try {
      const createUserDto: CreateUserDto = {
        partnerId: request.partnerId,
        email: request.email,
        phone: request.phone,
        password: request.password,
        displayName: request.displayName,
        isSystem: request.isSystem,
        roleIds: request.roleIds,
      };

      const user = await this.userService.create(createUserDto);
      
      return {
        id: user.id,
        partnerId: user.partnerId,
        email: user.email,
        phone: user.phone,
        status: user.status as any,
        displayName: user.displayName,
        isSystem: user.isSystem,
        failedLoginAttempts: user.failedLoginAttempts,
        lockedUntil: user.lockedUntil?.toISOString(),
        passwordChangedAt: user.passwordChangedAt?.toISOString(),
        passwordExpiresAt: user.passwordExpiresAt?.toISOString(),
        lastLoginAt: user.lastLoginAt?.toISOString(),
        lastLoginIp: user.lastLoginIp,
        mfaEnabled: user.mfaEnabled,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
        roles: [], // TODO: Map user roles
        permissions: [], // TODO: Map user permissions
      };
    } catch (error) {
      this.logger.error(`Failed to create user: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'GetUser')
  async getUser(request: GetUserRequest): Promise<GetUserResponse> {
    this.logger.debug(`Getting user: ${request.id}`);

    try {
      const user = await this.userService.findOne(request.id);
      
      return {
        id: user.id,
        partnerId: user.partnerId,
        email: user.email,
        phone: user.phone,
        status: user.status as any,
        displayName: user.displayName,
        isSystem: user.isSystem,
        failedLoginAttempts: user.failedLoginAttempts,
        lockedUntil: user.lockedUntil?.toISOString(),
        passwordChangedAt: user.passwordChangedAt?.toISOString(),
        passwordExpiresAt: user.passwordExpiresAt?.toISOString(),
        lastLoginAt: user.lastLoginAt?.toISOString(),
        lastLoginIp: user.lastLoginIp,
        mfaEnabled: user.mfaEnabled,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
        roles: [], // TODO: Map user roles
        permissions: [], // TODO: Map user permissions
      };
    } catch (error) {
      this.logger.error(`Failed to get user: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'ListUsers')
  async listUsers(request: ListUsersRequest): Promise<ListUsersResponse> {
    this.logger.debug(`Listing users: page=${request.page}, limit=${request.limit}`);

    try {
      const userListDto: UserListDto = {
        page: request.page,
        limit: request.limit,
        search: request.search,
        partnerId: request.partnerId,
        status: request.status as any,
        isSystem: request.isSystem,
      };

      const { users, total } = await this.userService.findAll(userListDto);
      
      const userResponses = users.map(user => ({
        id: user.id,
        partnerId: user.partnerId,
        email: user.email,
        phone: user.phone,
        status: user.status as any,
        displayName: user.displayName,
        isSystem: user.isSystem,
        failedLoginAttempts: user.failedLoginAttempts,
        lockedUntil: user.lockedUntil?.toISOString(),
        passwordChangedAt: user.passwordChangedAt?.toISOString(),
        passwordExpiresAt: user.passwordExpiresAt?.toISOString(),
        lastLoginAt: user.lastLoginAt?.toISOString(),
        lastLoginIp: user.lastLoginIp,
        mfaEnabled: user.mfaEnabled,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
        roles: [], // TODO: Map user roles
        permissions: [], // TODO: Map user permissions
      }));

      return {
        users: userResponses,
        total,
        page: request.page,
        limit: request.limit,
      };
    } catch (error) {
      this.logger.error(`Failed to list users: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'UpdateUser')
  async updateUser(request: UpdateUserRequest): Promise<UpdateUserResponse> {
    this.logger.debug(`Updating user: ${request.id}`);

    try {
      const updateUserDto: UpdateUserDto = {
        id: request.id,
        email: request.email,
        phone: request.phone,
        displayName: request.displayName,
        status: request.status as any,
        password: request.password,
        mfaEnabled: request.mfaEnabled,
        passwordExpiresAt: request.passwordExpiresAt,
      };

      const user = await this.userService.update(request.id, updateUserDto);
      
      return {
        id: user.id,
        partnerId: user.partnerId,
        email: user.email,
        phone: user.phone,
        status: user.status as any,
        displayName: user.displayName,
        isSystem: user.isSystem,
        failedLoginAttempts: user.failedLoginAttempts,
        lockedUntil: user.lockedUntil?.toISOString(),
        passwordChangedAt: user.passwordChangedAt?.toISOString(),
        passwordExpiresAt: user.passwordExpiresAt?.toISOString(),
        lastLoginAt: user.lastLoginAt?.toISOString(),
        lastLoginIp: user.lastLoginIp,
        mfaEnabled: user.mfaEnabled,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
        roles: [], // TODO: Map user roles
        permissions: [], // TODO: Map user permissions
      };
    } catch (error) {
      this.logger.error(`Failed to update user: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'DeleteUser')
  async deleteUser(request: DeleteUserRequest): Promise<DeleteUserResponse> {
    this.logger.debug(`Deleting user: ${request.id}`);

    try {
      await this.userService.remove(request.id);
      
      return {
        success: true,
        message: 'User deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to delete user: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'LockUser')
  async lockUser(request: LockUserRequest): Promise<LockUserResponse> {
    this.logger.debug(`Locking user: ${request.userId}`);

    try {
      await this.userService.lockUser(request.userId, request.durationMinutes, request.reason);
      
      return {
        success: true,
        message: 'User locked successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to lock user: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'UnlockUser')
  async unlockUser(request: UnlockUserRequest): Promise<UnlockUserResponse> {
    this.logger.debug(`Unlocking user: ${request.userId}`);

    try {
      await this.userService.unlockUser(request.userId, request.reason);
      
      return {
        success: true,
        message: 'User unlocked successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to unlock user: ${error.message}`);
      throw error;
    }
  }

  // =====================================================================
  // 인증
  // =====================================================================

  @GrpcMethod('AuthService', 'Login')
  async login(request: LoginRequest): Promise<LoginResponse> {
    this.logger.debug(`Login attempt for: ${request.email}`);

    try {
      const loginDto: LoginDto = {
        email: request.email,
        password: request.password,
        mfaCode: request.mfaCode,
        ipAddress: request.ipAddress,
        userAgent: request.userAgent,
        deviceFingerprint: request.deviceFingerprint,
      };

      const result = await this.authService.login(loginDto);
      
      return {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        user: {
          id: result.user.id,
          partnerId: result.user.partnerId,
          email: result.user.email,
          phone: result.user.phone,
          status: result.user.status as any,
          displayName: result.user.displayName,
          isSystem: result.user.isSystem,
          failedLoginAttempts: result.user.failedLoginAttempts,
          lockedUntil: result.user.lockedUntil?.toISOString(),
          passwordChangedAt: result.user.passwordChangedAt?.toISOString(),
          passwordExpiresAt: result.user.passwordExpiresAt?.toISOString(),
          lastLoginAt: result.user.lastLoginAt?.toISOString(),
          lastLoginIp: result.user.lastLoginIp,
          mfaEnabled: result.user.mfaEnabled,
          createdAt: result.user.createdAt.toISOString(),
          updatedAt: result.user.updatedAt.toISOString(),
          roles: [], // TODO: Map user roles
          permissions: [], // TODO: Map user permissions
        },
        sessionId: result.sessionId,
      };
    } catch (error) {
      this.logger.error(`Failed login attempt for ${request.email}: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'Logout')
  async logout(request: LogoutRequest): Promise<LogoutResponse> {
    this.logger.debug('Logout request');

    try {
      const logoutDto: LogoutDto = {
        accessToken: request.accessToken,
        reason: request.reason,
      };

      await this.authService.logout(logoutDto);
      
      return {
        success: true,
        message: 'Logged out successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to logout: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'RefreshToken')
  async refreshToken(request: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    this.logger.debug('Refresh token request');

    try {
      const refreshTokenDto: RefreshTokenDto = {
        refreshToken: request.refreshToken,
      };

      const result = await this.authService.refreshToken(refreshTokenDto);
      
      return {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
      };
    } catch (error) {
      this.logger.error(`Failed to refresh token: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'ChangePassword')
  async changePassword(request: ChangePasswordRequest): Promise<ChangePasswordResponse> {
    this.logger.debug(`Changing password for user: ${request.userId}`);

    try {
      const changePasswordDto: ChangePasswordDto = {
        userId: request.userId,
        currentPassword: request.currentPassword,
        newPassword: request.newPassword,
      };

      await this.authService.changePassword(
        changePasswordDto.userId,
        changePasswordDto.currentPassword,
        changePasswordDto.newPassword
      );
      
      return {
        success: true,
        message: 'Password changed successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to change password: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'ResetPassword')
  async resetPassword(request: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    this.logger.debug(`Resetting password for: ${request.email}`);

    try {
      const resetPasswordDto: ResetPasswordDto = {
        email: request.email,
        resetToken: request.resetToken,
        newPassword: request.newPassword,
      };

      await this.authService.resetPassword(
        resetPasswordDto.email,
        resetPasswordDto.resetToken,
        resetPasswordDto.newPassword
      );
      
      return {
        success: true,
        message: 'Password reset successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to reset password: ${error.message}`);
      throw error;
    }
  }

  // TODO: Implement remaining gRPC methods for roles, permissions, cameras, etc.
  // For brevity, I'm showing the pattern with user management and authentication
}
