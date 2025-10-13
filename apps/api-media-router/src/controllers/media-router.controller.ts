import { Controller, Get, Post, Put, Delete, Body, Param, Query, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { MediaRouterService } from '../services/media-router.service';
import { CreateRouteDto, UpdateRouteDto, RouteQueryDto } from '../dto/route.dto';

@ApiTags('Media Router')
@Controller('media-router')
export class MediaRouterController {
  private readonly logger = new Logger(MediaRouterController.name);

  constructor(private readonly mediaRouterService: MediaRouterService) {}

  @Post('routes')
  @ApiOperation({ summary: '미디어 라우트 생성' })
  @ApiResponse({ status: 201, description: '라우트가 성공적으로 생성됨' })
  async createRoute(@Body() createRouteDto: CreateRouteDto) {
    try {
      this.logger.log('Creating new media route');
      const route = await this.mediaRouterService.createRoute(createRouteDto);
      return {
        success: true,
        message: 'Route created successfully',
        data: route,
      };
    } catch (error) {
      this.logger.error('Failed to create route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create route',
      };
    }
  }

  @Get('routes')
  @ApiOperation({ summary: '미디어 라우트 목록 조회' })
  @ApiQuery({ name: 'page', required: false, description: '페이지 번호' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiQuery({ name: 'status', required: false, description: '라우트 상태' })
  @ApiResponse({ status: 200, description: '라우트 목록 조회 성공' })
  async listRoutes(@Query() query: RouteQueryDto) {
    try {
      this.logger.log('Listing media routes');
      const result = await this.mediaRouterService.listRoutes(query);
      return {
        success: true,
        message: 'Routes retrieved successfully',
        data: result.routes,
        pagination: result.pagination,
      };
    } catch (error) {
      this.logger.error('Failed to list routes:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list routes',
      };
    }
  }

  @Get('routes/:id')
  @ApiOperation({ summary: '특정 미디어 라우트 조회' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 조회 성공' })
  async getRoute(@Param('id') id: string) {
    try {
      this.logger.log(`Getting route: ${id}`);
      const route = await this.mediaRouterService.getRoute(id);
      return {
        success: true,
        message: 'Route retrieved successfully',
        data: route,
      };
    } catch (error) {
      this.logger.error('Failed to get route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get route',
      };
    }
  }

  @Put('routes/:id')
  @ApiOperation({ summary: '미디어 라우트 수정' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 수정 성공' })
  async updateRoute(@Param('id') id: string, @Body() updateRouteDto: UpdateRouteDto) {
    try {
      this.logger.log(`Updating route: ${id}`);
      const route = await this.mediaRouterService.updateRoute(id, updateRouteDto);
      return {
        success: true,
        message: 'Route updated successfully',
        data: route,
      };
    } catch (error) {
      this.logger.error('Failed to update route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update route',
      };
    }
  }

  @Delete('routes/:id')
  @ApiOperation({ summary: '미디어 라우트 삭제' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 삭제 성공' })
  async deleteRoute(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting route: ${id}`);
      await this.mediaRouterService.deleteRoute(id);
      return {
        success: true,
        message: 'Route deleted successfully',
      };
    } catch (error) {
      this.logger.error('Failed to delete route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete route',
      };
    }
  }

  @Post('routes/:id/activate')
  @ApiOperation({ summary: '미디어 라우트 활성화' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 활성화 성공' })
  async activateRoute(@Param('id') id: string) {
    try {
      this.logger.log(`Activating route: ${id}`);
      const route = await this.mediaRouterService.activateRoute(id);
      return {
        success: true,
        message: 'Route activated successfully',
        data: route,
      };
    } catch (error) {
      this.logger.error('Failed to activate route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to activate route',
      };
    }
  }

  @Post('routes/:id/deactivate')
  @ApiOperation({ summary: '미디어 라우트 비활성화' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 비활성화 성공' })
  async deactivateRoute(@Param('id') id: string) {
    try {
      this.logger.log(`Deactivating route: ${id}`);
      const route = await this.mediaRouterService.deactivateRoute(id);
      return {
        success: true,
        message: 'Route deactivated successfully',
        data: route,
      };
    } catch (error) {
      this.logger.error('Failed to deactivate route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to deactivate route',
      };
    }
  }

  @Get('routes/:id/status')
  @ApiOperation({ summary: '미디어 라우트 상태 조회' })
  @ApiParam({ name: 'id', description: '라우트 ID' })
  @ApiResponse({ status: 200, description: '라우트 상태 조회 성공' })
  async getRouteStatus(@Param('id') id: string) {
    try {
      this.logger.log(`Getting route status: ${id}`);
      const status = await this.mediaRouterService.getRouteStatus(id);
      return {
        success: true,
        message: 'Route status retrieved successfully',
        data: status,
      };
    } catch (error) {
      this.logger.error('Failed to get route status:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get route status',
      };
    }
  }
}
