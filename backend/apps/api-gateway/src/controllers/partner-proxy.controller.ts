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
  Request,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard, ROLES_KEY } from '../guards/roles.guard';
import { SetMetadata } from '@nestjs/common';

// Decorators
const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Controller('api/v1/partner')
@ApiTags('Partner Management')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class PartnerProxyController {
  private readonly logger = new Logger(PartnerProxyController.name);

  constructor() {}

  @Post('partners')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Create a new partner' })
  @ApiResponse({ status: 201, description: 'Partner created successfully' })
  async createPartner(@Body() createPartnerDto: any, @Request() _req) {
    // Mock response for now
    return {
      id: '1',
      name: createPartnerDto.name,
      email: createPartnerDto.email,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
  }

  @Get('partners')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get list of partners' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Partners retrieved successfully' })
  async getPartners(@Query('page') page = 1, @Query('limit') limit = 10) {
    // Mock response for now
    return {
      data: [],
      total: 0,
      page,
      limit,
    };
  }

  @Get('partners/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get partner by ID' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner retrieved successfully' })
  async getPartner(@Param('id') id: string) {
    // Mock response for now
    return {
      id,
      name: 'Partner Name',
      email: 'partner@example.com',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
  }

  @Put('partners/:id')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Update partner' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner updated successfully' })
  async updatePartner(@Param('id') id: string, @Body() updatePartnerDto: any) {
    // Mock response for now
    return {
      id,
      ...updatePartnerDto,
      updatedAt: new Date().toISOString(),
    };
  }

  @Delete('partners/:id')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Delete partner' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner deleted successfully' })
  async deletePartner(@Param('id') _id: string) {
    // Mock response for now
    return {
      success: true,
      message: 'Partner deleted successfully',
    };
  }

  @Get('partners/:id/statistics')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get partner statistics' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner statistics retrieved successfully' })
  async getPartnerStatistics(@Param('id') id: string) {
    // Mock response for now
    return {
      partnerId: id,
      totalDevices: 0,
      activeDevices: 0,
      totalStreams: 0,
      activeStreams: 0,
    };
  }

  @Get('partners/:id/dashboard')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get partner dashboard' })
  @ApiParam({ name: 'id', description: 'Partner ID' })
  @ApiResponse({ status: 200, description: 'Partner dashboard retrieved successfully' })
  async getPartnerDashboard(@Param('id') id: string) {
    // Mock response for now
    return {
      partnerId: id,
      overview: {
        totalDevices: 0,
        activeDevices: 0,
        totalStreams: 0,
        activeStreams: 0,
      },
      recentActivity: [],
    };
  }
}
