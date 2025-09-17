import { Controller, Get, Post, Body, UseGuards, Request, Logger, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';
import { GatewayService } from '../services/gateway.service';
import { AuthService } from '../services/auth.service';
import { LoginRequest, LoginResponse, RefreshTokenRequest, RefreshTokenResponse, LoginRequestDto, LoginResponseDto, RefreshTokenRequestDto, RefreshTokenResponseDto } from '../dto/auth.dto';
import { AuthenticatedUser } from '../guards/auth.guard';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
const Public = () => SetMetadata('isPublic', true);

@ApiTags('Gateway')
@Controller('api/v1/gateway')
@UseGuards(ThrottlerGuard)
export class GatewayController {
  private readonly logger = new Logger(GatewayController.name);

  constructor(
    private readonly gatewayService: GatewayService,
    private readonly authService: AuthService,
  ) {}

  @Get('health')
  @Public()
  @ApiOperation({ summary: 'Gateway health check' })
  @ApiResponse({ status: 200, description: 'Gateway is healthy' })
  @ApiResponse({ status: 503, description: 'Gateway is unhealthy' })
  async getHealth() {
    const health = await this.gatewayService.getServiceHealth();
    
    return {
      status: health.gateway.status,
      timestamp: new Date().toISOString(),
      uptime: health.gateway.uptime,
      version: health.gateway.version,
      services: health.services.map(service => ({
        name: service.name,
        status: service.status,
        responseTime: service.responseTime,
        circuitBreakerState: service.circuitBreakerState,
      })),
    };
  }

  @Get('metrics')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'super-admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get gateway metrics' })
  @ApiResponse({ status: 200, description: 'Gateway metrics retrieved successfully' })
  async getMetrics() {
    const metrics = await this.gatewayService.getServiceMetrics();
    
    return {
      timestamp: new Date().toISOString(),
      ...metrics,
    };
  }

  @Get('routes')
  @Public()
  @ApiOperation({ summary: 'Get available API routes' })
  @ApiResponse({ status: 200, description: 'API routes retrieved successfully' })
  async getRoutes() {
    return await this.gatewayService.getServiceRoutes();
  }

  @Post('auth/login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User login' })
  @ApiBody({ type: LoginRequestDto })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Login failed' })
  async login(@Body() loginRequest: LoginRequest, @Request() req): Promise<LoginResponse> {
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];
    
    return this.authService.login({
      ...loginRequest,
      ipAddress,
      userAgent,
    });
  }

  @Post('auth/refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({ type: RefreshTokenRequestDto })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refreshToken(@Body() refreshRequest: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    return this.authService.refreshToken(refreshRequest);
  }

  @Post('auth/logout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'User logout' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  async logout(@Request() req) {
    const user: AuthenticatedUser = req.user;
    return this.authService.logout(user.id);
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