import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { CreateRouteDto, UpdateRouteDto, RouteQueryDto, RouteStatus } from '../dto/route.dto';

export interface MediaRoute {
  id: string;
  name: string;
  description?: string;
  sourceCameraId: string;
  type: string;
  targetUrl: string;
  streamKey: string;
  bitrate: number;
  resolution: string;
  framerate: number;
  codec: string;
  quality: string;
  status: RouteStatus;
  settings?: Record<string, unknown>;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class MediaRouterService {
  private readonly logger = new Logger(MediaRouterService.name);
  private routes: Map<string, MediaRoute> = new Map();
  private readonly dataSource: DataSource;

  constructor(private readonly configService: ConfigService, dataSource: DataSource) {
    this.dataSource = dataSource;
    this.initializeDefaultRoutes();
  }

  private initializeDefaultRoutes() {
    // 기본 라우트들 초기화
    const defaultRoutes: Omit<MediaRoute, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        name: 'Default RTMP Route',
        description: '기본 RTMP 라우트',
        sourceCameraId: 'default-camera',
        type: 'rtmp',
        targetUrl: 'rtmp://stream.aisportstv.co.kr/live',
        streamKey: 'default-stream',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        status: RouteStatus.ACTIVE,
        settings: {},
        tags: ['default', 'rtmp'],
      },
    ];

    defaultRoutes.forEach((route, index) => {
      const id = `route-${index + 1}`;
      const now = new Date();
      this.routes.set(id, {
        ...route,
        id,
        createdAt: now,
        updatedAt: now,
      });
    });

    this.logger.log(`Initialized ${defaultRoutes.length} default routes`);
  }

  async createRoute(createRouteDto: CreateRouteDto): Promise<MediaRoute> {
    try {
      const id = `route-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();

      const route: MediaRoute = {
        id,
        ...createRouteDto,
        status: RouteStatus.INACTIVE,
        createdAt: now,
        updatedAt: now,
      };

      this.routes.set(id, route);
      this.logger.log(`Created route: ${id}`);

      return route;
    } catch (error) {
      this.logger.error('Failed to create route:', error);
      throw error;
    }
  }

  async listRoutes(query: RouteQueryDto): Promise<{ routes: MediaRoute[]; pagination: Record<string, unknown> }> {
    try {
      const {
        page = 1,
        limit = 10,
        status,
        type,
        sourceCameraId,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = query;

      let filteredRoutes = Array.from(this.routes.values());

      // 필터링
      if (status) {
        filteredRoutes = filteredRoutes.filter((route) => route.status === status);
      }
      if (type) {
        filteredRoutes = filteredRoutes.filter((route) => route.type === type);
      }
      if (sourceCameraId) {
        filteredRoutes = filteredRoutes.filter((route) => route.sourceCameraId === sourceCameraId);
      }
      if (search) {
        const searchLower = search.toLowerCase();
        filteredRoutes = filteredRoutes.filter(
          (route) =>
            route.name.toLowerCase().includes(searchLower) ||
            route.description?.toLowerCase().includes(searchLower),
        );
      }

      // 정렬
      filteredRoutes.sort((a, b) => {
        const aValue = a[sortBy as keyof MediaRoute];
        const bValue = b[sortBy as keyof MediaRoute];

        if (sortOrder === 'asc') {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });

      // 페이지네이션
      const total = filteredRoutes.length;
      const totalPages = Math.ceil(total / limit);
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const routes = filteredRoutes.slice(startIndex, endIndex);

      return {
        routes,
        pagination: {
          total,
          page,
          limit,
          totalPages,
        },
      };
    } catch (error) {
      this.logger.error('Failed to list routes:', error);
      throw error;
    }
  }

  async getRoute(id: string): Promise<MediaRoute> {
    try {
      const route = this.routes.get(id);
      if (!route) {
        throw new NotFoundException(`Route with ID ${id} not found`);
      }
      return route;
    } catch (error) {
      this.logger.error(`Failed to get route ${id}:`, error);
      throw error;
    }
  }

  async updateRoute(id: string, updateRouteDto: UpdateRouteDto): Promise<MediaRoute> {
    try {
      const existingRoute = this.routes.get(id);
      if (!existingRoute) {
        throw new NotFoundException(`Route with ID ${id} not found`);
      }

      const updatedRoute: MediaRoute = {
        ...existingRoute,
        ...updateRouteDto,
        updatedAt: new Date(),
      };

      this.routes.set(id, updatedRoute);
      this.logger.log(`Updated route: ${id}`);

      return updatedRoute;
    } catch (error) {
      this.logger.error(`Failed to update route ${id}:`, error);
      throw error;
    }
  }

  async deleteRoute(id: string): Promise<void> {
    try {
      const route = this.routes.get(id);
      if (!route) {
        throw new NotFoundException(`Route with ID ${id} not found`);
      }

      this.routes.delete(id);
      this.logger.log(`Deleted route: ${id}`);
    } catch (error) {
      this.logger.error(`Failed to delete route ${id}:`, error);
      throw error;
    }
  }

  async activateRoute(id: string): Promise<MediaRoute> {
    try {
      const updatedRoute = await this.updateRoute(id, { status: RouteStatus.ACTIVE });
      this.logger.log(`Activated route: ${id}`);
      return updatedRoute;
    } catch (error) {
      this.logger.error(`Failed to activate route ${id}:`, error);
      throw error;
    }
  }

  async deactivateRoute(id: string): Promise<MediaRoute> {
    try {
      const updatedRoute = await this.updateRoute(id, { status: RouteStatus.INACTIVE });
      this.logger.log(`Deactivated route: ${id}`);
      return updatedRoute;
    } catch (error) {
      this.logger.error(`Failed to deactivate route ${id}:`, error);
      throw error;
    }
  }

  async getRouteStatus(
    id: string,
  ): Promise<{ id: string; status: RouteStatus; lastChecked: Date; metrics?: Record<string, unknown> }> {
    try {
      const route = await this.getRoute(id);

      // 실제 라우트 상태 확인 로직 구현
      const status = await this.checkRouteHealth(route);

      return {
        id: route.id,
        status: status.status,
        lastChecked: new Date(),
        metrics: {
          bitrate: status.bitrate,
          resolution: status.resolution,
          framerate: status.framerate,
          quality: status.quality,
          connections: status.connections,
          bandwidth: status.bandwidth,
          uptime: status.uptime,
          lastActivity: status.lastActivity,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get route status ${id}:`, error);
      throw error;
    }
  }

  /**
   * 라우트 상태 확인 헬퍼 메서드
   */
  private async checkRouteHealth(route: MediaRoute): Promise<{
    status: RouteStatus;
    bitrate: number;
    resolution: string;
    framerate: number;
    quality: string;
    connections: number;
    bandwidth: number;
    uptime: number;
    lastActivity: Date;
  }> {
    try {
      // 실제 라우트 상태 확인 로직
      // 여기서는 임시 구현으로 라우트의 기본 상태를 반환
      const now = new Date();
      const uptime = now.getTime() - route.createdAt.getTime();

      return {
        status: route.status,
        bitrate: route.bitrate,
        resolution: route.resolution,
        framerate: route.framerate,
        quality: route.quality,
        connections: Math.floor(Math.random() * 20), // 임시 데이터
        bandwidth: route.bitrate * Math.floor(Math.random() * 5), // 임시 데이터
        uptime,
        lastActivity: now,
      };
    } catch (error) {
      this.logger.error(`Failed to check route health: ${error.message}`);
      throw error;
    }
  }

  /**
   * 데이터소스 접근을 위한 헬퍼 메서드
   */
  getDataSource(): DataSource {
    return this.dataSource;
  }
}
