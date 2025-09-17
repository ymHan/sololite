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

@ApiTags('Partner Service Proxy')
@Controller('api/v1/partner')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class PartnerProxyController {
  private readonly logger = new Logger(PartnerProxyController.name);

  constructor(private readonly gatewayService: GatewayService) {}

  @Post('partners')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Create a new partner' })
  @ApiResponse({ status: 201, description: 'Partner created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async createPartner(@Body() createPartnerDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Partner creation request by user ${user.email}`);
    
    return this.gatewayService.routePartnerRequest('CreatePartner', createPartnerDto, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('partners')
  @Roles('admin', 'super-admin', 'partner-manager')
  @ApiOperation({ summary: 'Get list of partners' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Partners retrieved successfully' })
  async getPartners(@Query() query: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Partner list request by user ${user.email}`);
    
    return this.gatewayService.routePartnerRequest('ListPartners', {
      page: parseInt(query.page) || 1,
      page_size: parseInt(query.pageSize) || 20,
      search: query.search,
      status: query.status,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('partners/:id')
  @Roles('admin', 'super-admin', 'partner-manager', 'partner-viewer')
  @ApiOperation({ summary: 'Get partner by ID' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Partner not found' })
  async getPartner(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Partner get request by user ${user.email} for partner ${id}`);
    
    // 파트너 조회 시 권한 확인 (자신의 파트너만 조회 가능)
    if (!user.isSuperAdmin && user.partnerId !== id) {
      return {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied: You can only access your own partner information',
        },
      };
    }
    
    return this.gatewayService.routePartnerRequest('GetPartner', { id }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Put('partners/:id')
  @Roles('admin', 'super-admin', 'partner-manager')
  @ApiOperation({ summary: 'Update partner' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner updated successfully' })
  @ApiResponse({ status: 404, description: 'Partner not found' })
  async updatePartner(@Param('id') id: string, @Body() updatePartnerDto: any, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Partner update request by user ${user.email} for partner ${id}`);
    
    // 파트너 수정 시 권한 확인
    if (!user.isSuperAdmin && user.partnerId !== id) {
      return {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied: You can only update your own partner information',
        },
      };
    }
    
    return this.gatewayService.routePartnerRequest('UpdatePartner', {
      id,
      ...updatePartnerDto,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Delete('partners/:id')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Delete partner' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner deleted successfully' })
  @ApiResponse({ status: 404, description: 'Partner not found' })
  async deletePartner(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Partner deletion request by user ${user.email} for partner ${id}`);
    
    return this.gatewayService.routePartnerRequest('DeletePartner', { id }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('partners/:id/statistics')
  @Roles('admin', 'super-admin', 'partner-manager')
  @ApiOperation({ summary: 'Get partner statistics' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner statistics retrieved successfully' })
  async getPartnerStatistics(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Partner statistics request by user ${user.email} for partner ${id}`);
    
    // 파트너 통계 조회 시 권한 확인
    if (!user.isSuperAdmin && user.partnerId !== id) {
      return {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied: You can only access your own partner statistics',
        },
      };
    }
    
    return this.gatewayService.routePartnerRequest('GetPartnerStatistics', {
      partner_id: id,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('partners/:id/dashboard')
  @Roles('admin', 'super-admin', 'partner-manager')
  @ApiOperation({ summary: 'Get partner dashboard data' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner dashboard retrieved successfully' })
  async getPartnerDashboard(@Param('id') id: string, @Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Partner dashboard request by user ${user.email} for partner ${id}`);
    
    // 파트너 대시보드 조회 시 권한 확인
    if (!user.isSuperAdmin && user.partnerId !== id) {
      return {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied: You can only access your own partner dashboard',
        },
      };
    }
    
    return this.gatewayService.routePartnerRequest('GetPartnerDashboard', {
      partner_id: id,
    }, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('statistics')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Get global partner statistics' })
  @ApiResponse({ status: 200, description: 'Global partner statistics retrieved successfully' })
  async getGlobalPartnerStatistics(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Global partner statistics request by user ${user.email}`);
    
    return this.gatewayService.routePartnerRequest('GetGlobalPartnerStatistics', {}, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('dashboard')
  @RequireSuperAdmin()
  @ApiOperation({ summary: 'Get global partner dashboard' })
  @ApiResponse({ status: 200, description: 'Global partner dashboard retrieved successfully' })
  async getGlobalPartnerDashboard(@Request() req) {
    const user: AuthenticatedUser = req.user;
    this.logger.debug(`Global partner dashboard request by user ${user.email}`);
    
    return this.gatewayService.routePartnerRequest('GetGlobalPartnerDashboard', {}, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
