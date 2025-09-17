import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';
import { GatewayService } from '../services/gateway.service';
import { AuthenticatedUser } from '../guards/auth.guard';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
const RequireSuperAdmin = () => SetMetadata('requireSuperAdmin', true);

@ApiTags('Admin Service Proxy')
@Controller('api/v1/admin')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminProxyController {
  private readonly logger = new Logger(AdminProxyController.name);

  constructor(private readonly gatewayService: GatewayService) {}

  @Post('admins')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Create a new admin' })
  @ApiResponse({ status: 201, description: 'Admin created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async createAdmin(@Body() createAdminDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin creation request by user ${user.email}`);
    
    return this.gatewayService.routeAdminRequest('CreateAdmin', createAdminDto, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('admins')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get list of admins' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Admins retrieved successfully' })
  async getAdmins(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin list request by user ${user.email}`);
    
    return this.gatewayService.routeAdminRequest('ListAdmins', {
      page: parseInt(query.page) || 1,
      page_size: parseInt(query.pageSize) || 20,
      search: query.search,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('admins/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get admin by ID' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async getAdmin(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin get request by user ${user.email} for admin ${id}`);
    
    return this.gatewayService.routeAdminRequest('GetAdmin', { id }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Put('admins/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Update admin' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin updated successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async updateAdmin(@Param('id') id: string, @Body() updateAdminDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin update request by user ${user.email} for admin ${id}`);
    
    return this.gatewayService.routeAdminRequest('UpdateAdmin', {
      id,
      ...updateAdminDto,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Delete('admins/:id')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Delete admin' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin deleted successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async deleteAdmin(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin deletion request by user ${user.email} for admin ${id}`);
    
    return this.gatewayService.routeAdminRequest('DeleteAdmin', { id }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('admins/:id/approve')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Approve admin' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin approved successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async approveAdmin(@Param('id') id: string, @Body() approveDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin approval request by user ${user.email} for admin ${id}`);
    
    return this.gatewayService.routeAdminRequest('ApproveAdmin', {
      admin_id: id,
      reason: approveDto.reason,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('admins/:id/lock')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Lock admin account' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin locked successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async lockAdmin(@Param('id') id: string, @Body() lockDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin lock request by user ${user.email} for admin ${id}`);
    
    return this.gatewayService.routeAdminRequest('LockAdmin', {
      admin_id: id,
      duration_minutes: lockDto.durationMinutes,
      reason: lockDto.reason,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('admins/:id/unlock')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Unlock admin account' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin unlocked successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async unlockAdmin(@Param('id') id: string, @Body() unlockDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Admin unlock request by user ${user.email} for admin ${id}`);
    
    return this.gatewayService.routeAdminRequest('UnlockAdmin', {
      admin_id: id,
      reason: unlockDto.reason,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('roles')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get list of roles' })
  @ApiResponse({ status: 200, description: 'Roles retrieved successfully' })
  async getRoles(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Roles list request by user ${user.email}`);
    
    return this.gatewayService.routeAdminRequest('ListAdminRoles', {}, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('permissions')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get list of permissions' })
  @ApiResponse({ status: 200, description: 'Permissions retrieved successfully' })
  async getPermissions(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Permissions list request by user ${user.email}`);
    
    return this.gatewayService.routeAdminRequest('ListAdminPermissions', {}, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('security-policies')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Get list of security policies' })
  @ApiResponse({ status: 200, description: 'Security policies retrieved successfully' })
  async getSecurityPolicies(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Security policies list request by user ${user.email}`);
    
    return this.gatewayService.routeAdminRequest('ListSecurityPolicies', {}, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('ip-access-controls')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Get list of IP access controls' })
  @ApiResponse({ status: 200, description: 'IP access controls retrieved successfully' })
  async getIpAccessControls(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`IP access controls list request by user ${user.email}`);
    
    return this.gatewayService.routeAdminRequest('ListIpAccessControls', {}, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('audit-logs')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Get audit logs' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  async getAuditLogs(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Audit logs request by user ${user.email}`);
    
    return this.gatewayService.routeAdminRequest('ListAdminAuditLogs', {
      page: parseInt(query.page) || 1,
      page_size: parseInt(query.pageSize) || 20,
      action: query.action,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
