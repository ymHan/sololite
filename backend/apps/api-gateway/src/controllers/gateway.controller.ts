import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  LoginRequestDto,
  RefreshTokenRequestDto,
} from '../dto/auth.dto';
import { AuthenticatedUser } from '../guards/auth.guard';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
const Public = () => SetMetadata('isPublic', true);

@ApiTags('Gateway')
@Controller('api/v1/gateway')
@UseGuards(ThrottlerGuard)
export class GatewayController {
  private readonly logger = new Logger(GatewayController.name);

  constructor() {}

  @Get('health')
  @Public()
  @ApiOperation({ summary: 'Gateway health check' })
  @ApiResponse({ status: 200, description: 'Gateway is healthy' })
  @ApiResponse({ status: 503, description: 'Gateway is unhealthy' })
  async getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
      services: [
        {
          name: 'admin-service',
          status: 'healthy',
          responseTime: 50,
          circuitBreakerState: 'CLOSED',
        },
        {
          name: 'camera-service',
          status: 'healthy',
          responseTime: 45,
          circuitBreakerState: 'CLOSED',
        },
        {
          name: 'partner-service',
          status: 'healthy',
          responseTime: 40,
          circuitBreakerState: 'CLOSED',
        },
        {
          name: 'wza-monitor-service',
          status: 'healthy',
          responseTime: 55,
          circuitBreakerState: 'CLOSED',
        },
      ],
    };
  }

  @Get('metrics')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'super-admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get gateway metrics' })
  @ApiResponse({ status: 200, description: 'Gateway metrics retrieved successfully' })
  async getMetrics() {
    return {
      timestamp: new Date().toISOString(),
      totalRequests: 1000,
      successfulRequests: 950,
      failedRequests: 50,
      averageResponseTime: 120,
      requestsPerMinute: 60,
      errorRate: 0.05,
    };
  }

  @Get('routes')
  @Public()
  @ApiOperation({ summary: 'Get available API routes' })
  @ApiResponse({ status: 200, description: 'API routes retrieved successfully' })
  async getRoutes() {
    return {
      routes: [
        { service: 'admin', path: '/api/v1/admin/*', methods: ['GET', 'POST', 'PUT', 'DELETE'] },
        { service: 'camera', path: '/api/v1/camera/*', methods: ['GET', 'POST', 'PUT', 'DELETE'] },
        {
          service: 'partner',
          path: '/api/v1/partner/*',
          methods: ['GET', 'POST', 'PUT', 'DELETE'],
        },
        { service: 'wza-monitor', path: '/api/v1/wza-monitor/*', methods: ['GET', 'POST'] },
      ],
    };
  }

  @Post('auth/login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User login' })
  @ApiBody({ type: LoginRequestDto })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Login failed' })
  async login(@Body() loginRequest: LoginRequest, @Request() _req): Promise<LoginResponse> {
    // Mock login response for now
    return {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      expiresIn: 3600,
      user: {
        id: '1',
        email: loginRequest.email,
        name: loginRequest.email.split('@')[0],
        roles: ['user'],
        permissions: ['read'],
      },
      session: {
        id: 'session-1',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
        ipAddress: _req.ip || '127.0.0.1',
        userAgent: _req.headers['user-agent'] || 'Unknown',
      },
    };
  }

  @Post('auth/refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({ type: RefreshTokenRequestDto })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refreshToken(@Body() _refreshRequest: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    // Mock refresh token response for now
    return {
      accessToken: 'new-mock-access-token',
      refreshToken: 'new-mock-refresh-token',
      expiresIn: 3600,
    };
  }

  @Post('auth/logout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'User logout' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  async logout(@Request() _req) {
    // Mock logout response for now
    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  @Get('auth/me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user information' })
  @ApiResponse({ status: 200, description: 'User information retrieved successfully' })
  async getCurrentUser(@Request() req) {
    const user: AuthenticatedUser = req.user;
    return {
      id: user.id,
      email: user.email,
      partnerId: user.partnerId,
      roles: user.roles,
      permissions: user.permissions,
      isSuperAdmin: user.isSuperAdmin,
    };
  }
}
