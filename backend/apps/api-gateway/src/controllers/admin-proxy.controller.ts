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

@Controller('api/v1/admin')
@ApiTags('Admin Management')
@UseGuards(ThrottlerGuard, AuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminProxyController {
  private readonly logger = new Logger(AdminProxyController.name);

  constructor() {}

  @Post('admins')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Create a new admin' })
  @ApiResponse({ status: 201, description: 'Admin created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async createAdmin(@Body() createAdminDto: any, @Request() _req) {
    // Mock response for now
    return {
      id: '1',
      username: createAdminDto.username,
      email: createAdminDto.email,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
  }

  @Get('admins')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get list of admins' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Admins retrieved successfully' })
  async getAdmins(@Query('page') page = 1, @Query('limit') limit = 10) {
    // Mock response for now
    return {
      data: [],
      total: 0,
      page,
      limit,
    };
  }

  @Get('admins/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Get admin by ID' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async getAdmin(@Param('id') id: string) {
    // Mock response for now
    return {
      id,
      username: 'admin',
      email: 'admin@example.com',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
  }

  @Put('admins/:id')
  @Roles('admin', 'super-admin')
  @ApiOperation({ summary: 'Update admin' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin updated successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async updateAdmin(@Param('id') _id: string, @Body() updateAdminDto: any) {
    // Mock response for now
    return {
      id: _id,
      ...updateAdminDto,
      updatedAt: new Date().toISOString(),
    };
  }

  @Delete('admins/:id')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Delete admin' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin deleted successfully' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  async deleteAdmin(@Param('id') _id: string) {
    // Mock response for now
    return {
      success: true,
      message: 'Admin deleted successfully',
    };
  }

  @Post('admins/:id/approve')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Approve admin' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin approved successfully' })
  async approveAdmin(@Param('id') _id: string) {
    // Mock response for now
    return {
      success: true,
      message: 'Admin approved successfully',
    };
  }

  @Post('admins/:id/lock')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Lock admin account' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin locked successfully' })
  async lockAdmin(@Param('id') _id: string) {
    // Mock response for now
    return {
      success: true,
      message: 'Admin locked successfully',
    };
  }

  @Post('admins/:id/unlock')
  @Roles('super-admin')
  @ApiOperation({ summary: 'Unlock admin account' })
  @ApiParam({ name: 'id', description: 'Admin ID' })
  @ApiResponse({ status: 200, description: 'Admin unlocked successfully' })
  async unlockAdmin(@Param('id') _id: string) {
    // Mock response for now
    return {
      success: true,
      message: 'Admin unlocked successfully',
    };
  }
}
