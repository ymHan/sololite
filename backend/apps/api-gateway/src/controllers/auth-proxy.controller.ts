import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Logger,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthGuard } from '../guards/auth.guard';
import { Public } from '../decorators/auth.decorators';
import { ServiceRegistryService } from '../services/service-registry.service';

@ApiTags('Auth Service Proxy')
@Controller('v1/auth')
export class AuthProxyController {
  private readonly logger = new Logger(AuthProxyController.name);

  constructor(
    private readonly serviceRegistry: ServiceRegistryService,
  ) {}

  // =====================================================================
  // 인증 엔드포인트 (Public)
  // =====================================================================

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User login' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Login failed' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'admin@sololite.com' },
        password: { type: 'string', example: 'admin123!' },
        mfaCode: { type: 'string', example: '123456' },
        ipAddress: { type: 'string', example: '192.168.1.1' },
        userAgent: { type: 'string', example: 'Mozilla/5.0...' },
        deviceFingerprint: { type: 'string', example: 'device123' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Login failed' })
  async login(@Body() loginRequest: any) {
    this.logger.debug('Login request received');
    
    try {
      // Call actual auth service via gRPC
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.Login({
          email: loginRequest.email,
          password: loginRequest.password,
          mfaCode: loginRequest.mfaCode,
          ipAddress: loginRequest.ipAddress,
          userAgent: loginRequest.userAgent,
          deviceFingerprint: loginRequest.deviceFingerprint,
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('gRPC response received:', response);

      return {
        success: true,
        accessToken: response?.accessToken,
        refreshToken: response?.refreshToken,
        expiresIn: response?.expiresIn,
        user: response?.user,
        sessionId: response?.sessionId,
      };
    } catch (error) {
      this.logger.error('Login failed:', error);
      return {
        success: false,
        error: error.message || 'Login failed',
      };
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'User logout' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
        reason: { type: 'string', example: 'user_logout' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  async logout(@Body() logoutRequest: any) {
    this.logger.debug('Logout request received');
    
    try {
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.Logout({
          accessToken: logoutRequest.accessToken,
          reason: logoutRequest.reason || 'user_logout',
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('Logout gRPC response received:', response);

      return {
        success: true,
        message: 'Logged out successfully',
        sessionId: response?.sessionId,
      };
    } catch (error) {
      this.logger.error('Logout failed:', error);
      return {
        success: false,
        error: error.message || 'Logout failed',
      };
    }
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refreshToken(@Body() refreshRequest: any) {
    this.logger.debug('Refresh token request received');
    
    try {
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.RefreshToken({
          refreshToken: refreshRequest.refreshToken,
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('Refresh token gRPC response received:', response);

      return {
        success: true,
        accessToken: response?.accessToken,
        refreshToken: response?.refreshToken,
        expiresIn: response?.expiresIn,
      };
    } catch (error) {
      this.logger.error('Refresh token failed:', error);
      return {
        success: false,
        error: error.message || 'Token refresh failed',
      };
    }
  }

  // =====================================================================
  // 사용자 관리 엔드포인트
  // =====================================================================

  @Post('users')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create user' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        partnerId: { type: 'string', example: '123e4567-e89b-12d3-a456-426614174000' },
        email: { type: 'string', example: 'partner@example.com' },
        password: { type: 'string', example: 'PartnerPassword123!' },
        displayName: { type: 'string', example: '파트너 사용자' },
        isSystem: { type: 'boolean', example: false },
        roleIds: { type: 'array', items: { type: 'string' } },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async createUser(@Body() createUserRequest: any) {
    this.logger.debug('Create user request received');
    
    try {
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.CreateUser({
          partnerId: createUserRequest.partnerId,
          email: createUserRequest.email,
          password: createUserRequest.password,
          displayName: createUserRequest.displayName,
          isSystem: createUserRequest.isSystem || false,
          roleIds: createUserRequest.roleIds || [],
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('Create user gRPC response received:', response);

      return {
        success: true,
        id: response?.id,
        email: response?.email,
        displayName: response?.displayName,
        status: response?.status || 'pending',
        createdAt: response?.createdAt || new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('Create user failed:', error);
      return {
        success: false,
        error: error.message || 'User creation failed',
      };
    }
  }

  @Get('users')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List users' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'search', required: false, type: String, example: 'john' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  async listUsers(@Query() query: any) {
    this.logger.debug('List users request received');
    
    try {
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.ListUsers({
          page: query.page || 1,
          limit: query.limit || 10,
          search: query.search || '',
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('List users gRPC response received:', response);

      return {
        success: true,
        users: response?.users || [],
        total: response?.total || 0,
        page: query.page || 1,
        limit: query.limit || 10,
      };
    } catch (error) {
      this.logger.error('List users failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to list users',
      };
    }
  }

  @Get('users/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', type: String, example: 'user-123' })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUser(@Param('id') id: string) {
    this.logger.debug(`Get user request received for ID: ${id}`);
    
    try {
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.GetUser({
          id: id,
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('Get user gRPC response received:', response);

      return {
        success: true,
        id: response?.id,
        email: response?.email,
        displayName: response?.displayName,
        status: response?.status,
        createdAt: response?.createdAt,
        updatedAt: response?.updatedAt,
      };
    } catch (error) {
      this.logger.error('Get user failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to get user',
      };
    }
  }

  @Put('users/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user' })
  @ApiParam({ name: 'id', type: String, example: 'user-123' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'updated@example.com' },
        displayName: { type: 'string', example: 'Updated Name' },
        status: { type: 'string', example: 'active' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateUser(@Param('id') id: string, @Body() updateRequest: any) {
    this.logger.debug(`Update user request received for ID: ${id}`);
    
    try {
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.UpdateUser({
          id: id,
          email: updateRequest.email,
          displayName: updateRequest.displayName,
          status: updateRequest.status,
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('Update user gRPC response received:', response);

      return {
        success: true,
        id: response?.id,
        email: response?.email,
        displayName: response?.displayName,
        status: response?.status,
        updatedAt: response?.updatedAt || new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('Update user failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to update user',
      };
    }
  }

  @Delete('users/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete user' })
  @ApiParam({ name: 'id', type: String, example: 'user-123' })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUser(@Param('id') id: string) {
    this.logger.debug(`Delete user request received for ID: ${id}`);
    
    try {
      const authClient = this.serviceRegistry.getGrpcClient('auth-service');
      if (!authClient) {
        this.logger.error('Auth service client not available');
        return {
          success: false,
          error: 'Auth service unavailable',
        };
      }

      const response: any = await new Promise((resolve, reject) => {
        authClient.DeleteUser({
          id: id,
        }, (error: any, result: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        });
      });

      this.logger.debug('Delete user gRPC response received:', response);

      return {
        success: true,
        message: 'User deleted successfully',
        deletedAt: response?.deletedAt || new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('Delete user failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete user',
      };
    }
  }

  @Post('users/:id/lock')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lock user account' })
  @ApiParam({ name: 'id', type: String, example: 'user-123' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        reason: { type: 'string', example: 'suspicious_activity' },
        durationMinutes: { type: 'number', example: 60 },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'User locked successfully' })
  async lockUser(@Param('id') id: string, @Body() lockRequest: any) {
    this.logger.debug(`Lock user request received for ID: ${id}`);
    
    // TODO: Call auth service
    return {
      success: true,
      message: 'User locked successfully',
    };
  }

  @Post('users/:id/unlock')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unlock user account' })
  @ApiParam({ name: 'id', type: String, example: 'user-123' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        reason: { type: 'string', example: 'admin_override' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'User unlocked successfully' })
  async unlockUser(@Param('id') id: string, @Body() unlockRequest: any) {
    this.logger.debug(`Unlock user request received for ID: ${id}`);
    
    // TODO: Call auth service
    return {
      success: true,
      message: 'User unlocked successfully',
    };
  }

  // =====================================================================
  // 역할 관리 엔드포인트
  // =====================================================================

  @Post('roles')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create role' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        code: { type: 'string', example: 'MANAGER' },
        name: { type: 'string', example: 'Manager' },
        description: { type: 'string', example: 'Manager role with limited admin access' },
        permissionIds: { type: 'array', items: { type: 'string' } },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Role created successfully' })
  async createRole(@Body() createRoleRequest: any) {
    this.logger.debug('Create role request received');
    
    // TODO: Call auth service
    return {
      id: 'role-123',
      code: createRoleRequest.code,
      name: createRoleRequest.name,
      description: createRoleRequest.description,
      createdAt: new Date().toISOString(),
    };
  }

  @Get('roles')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List roles' })
  @ApiResponse({ status: 200, description: 'Roles retrieved successfully' })
  async listRoles() {
    this.logger.debug('List roles request received');
    
    // TODO: Call auth service
    return {
      roles: [
        {
          id: 'role-1',
          code: 'ADMIN',
          name: 'Administrator',
          description: 'Full system access',
          createdAt: new Date().toISOString(),
        },
      ],
      total: 1,
    };
  }

  // =====================================================================
  // 보안 정책 엔드포인트
  // =====================================================================

  @Post('security/policies')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create security policy' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Strict Password Policy' },
        type: { type: 'string', example: 'password' },
        config: {
          type: 'object',
          properties: {
            min_length: { type: 'number', example: 12 },
            require_uppercase: { type: 'boolean', example: true },
            require_lowercase: { type: 'boolean', example: true },
            require_numbers: { type: 'boolean', example: true },
            require_special_chars: { type: 'boolean', example: true },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Security policy created successfully' })
  async createSecurityPolicy(@Body() createPolicyRequest: any) {
    this.logger.debug('Create security policy request received');
    
    // TODO: Call auth service
    return {
      id: 'policy-123',
      name: createPolicyRequest.name,
      type: createPolicyRequest.type,
      config: createPolicyRequest.config,
      createdAt: new Date().toISOString(),
    };
  }

  @Post('security/validate-password')
  @Public()
  @ApiOperation({ summary: 'Validate password against policy' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        password: { type: 'string', example: 'MySecurePassword123!' },
        policyName: { type: 'string', example: 'Default Password Policy' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Password validation result' })
  async validatePassword(@Body() validateRequest: any) {
    this.logger.debug('Validate password request received');
    
    // TODO: Call auth service
    return {
      valid: true,
      errors: [],
    };
  }

  @Post('security/check-ip')
  @Public()
  @ApiOperation({ summary: 'Check IP access' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        ipAddress: { type: 'string', example: '192.168.1.1' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'IP access check result' })
  async checkIpAccess(@Body() checkRequest: any) {
    this.logger.debug('Check IP access request received');
    
    // TODO: Call auth service
    return {
      allowed: true,
      reason: 'IP is in whitelist',
      ruleName: 'Office Network',
    };
  }
}
