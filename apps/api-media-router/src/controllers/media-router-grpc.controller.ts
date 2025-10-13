import { Injectable, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { MediaRouterService } from '../services/media-router.service';
import { StreamService } from '../services/stream.service';
import { RouteType, RouteStatus } from '../dto/route.dto';
import { StreamType, StreamStatus } from '../dto/stream.dto';

// gRPC 요청/응답 타입 정의
interface GrpcCreateRouteRequest {
  name: string;
  description?: string;
  source_camera_id: string;
  type: string;
  target_url: string;
  stream_key: string;
  bitrate: number;
  resolution: string;
  framerate: number;
  codec: string;
  quality: string;
  auto_start: boolean;
  recording: boolean;
  settings?: Record<string, unknown>;
  tags?: string[];
}

interface GrpcCreateRouteResponse {
  success: boolean;
  message: string;
  route_id?: string;
  route?: {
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
    status: string;
    createdAt: string;
    updatedAt: string;
  };
}

interface GrpcCreateStreamRequest {
  name: string;
  description?: string;
  camera_id: string;
  route_id?: string;
  type: string;
  stream_url: string;
  stream_key: string;
  bitrate: number;
  resolution: string;
  framerate: number;
  codec: string;
  quality: string;
  auto_start: boolean;
  recording: boolean;
  settings?: Record<string, unknown>;
  tags?: string[];
}

interface GrpcCreateStreamResponse {
  success: boolean;
  message: string;
  stream_id?: string;
  stream?: {
    id: string;
    name: string;
    description?: string;
    cameraId: string;
    routeId?: string;
    type: string;
    streamUrl: string;
    streamKey: string;
    bitrate: number;
    resolution: string;
    framerate: number;
    codec: string;
    quality: string;
    status: string;
    recording: boolean;
    createdAt: string;
    updatedAt: string;
  };
}

interface GrpcListRoutesRequest {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  type?: string;
  source_camera_id?: string;
  sort_by?: string;
  sort_order?: string;
}

interface GrpcListStreamsRequest {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  type?: string;
  camera_id?: string;
  route_id?: string;
}

interface GrpcGetRouteRequest {
  route_id: string;
}

interface GrpcGetStreamRequest {
  stream_id: string;
}

interface GrpcUpdateRouteRequest {
  route_id: string;
  name?: string;
  description?: string;
  status?: string;
  settings?: Record<string, unknown>;
}

interface GrpcUpdateStreamRequest {
  stream_id: string;
  name?: string;
  description?: string;
  status?: string;
  settings?: Record<string, unknown>;
}

interface GrpcDeleteRouteRequest {
  route_id: string;
}

interface GrpcDeleteStreamRequest {
  stream_id: string;
}

interface GrpcStartRouteRequest {
  route_id: string;
}

interface GrpcStopRouteRequest {
  route_id: string;
}

interface GrpcStartStreamRequest {
  stream_id: string;
}

interface GrpcStopStreamRequest {
  stream_id: string;
}

interface GrpcGetRouteStatusRequest {
  route_id: string;
}

interface GrpcGetStreamStatusRequest {
  stream_id: string;
}

interface GrpcGetRouteMetricsRequest {
  route_id: string;
  period?: string;
}

interface GrpcGetStreamMetricsRequest {
  stream_id: string;
  period?: string;
}

interface GrpcGenericResponse {
  success: boolean;
  message: string;
  data?: Record<string, unknown>;
  routes?: Array<{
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
    status: string;
    createdAt: string;
    updatedAt: string;
  }>;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export class MediaRouterGrpcController {
  private readonly logger = new Logger(MediaRouterGrpcController.name);

  constructor(
    private readonly mediaRouterService: MediaRouterService,
    private readonly streamService: StreamService,
  ) {}

  // 라우트 관리
  @GrpcMethod('MediaRouterService', 'CreateRoute')
  async createRoute(data: GrpcCreateRouteRequest): Promise<GrpcCreateRouteResponse> {
    try {
      this.logger.log(`gRPC: Creating route: ${data.name}`);
      const route = await this.mediaRouterService.createRoute({
        name: data.name,
        description: data.description,
        sourceCameraId: data.source_camera_id,
        type: data.type as RouteType,
        targetUrl: data.target_url,
        streamKey: data.stream_key,
        bitrate: data.bitrate,
        resolution: data.resolution,
        framerate: data.framerate,
        codec: data.codec,
        quality: data.quality,
        settings: data.settings,
        tags: data.tags,
      });

      return {
        success: true,
        message: 'Route created successfully',
        route: {
          id: route.id,
          name: route.name,
          description: route.description || '',
          sourceCameraId: route.sourceCameraId,
          type: route.type,
          targetUrl: route.targetUrl,
          streamKey: route.streamKey,
          bitrate: route.bitrate,
          resolution: route.resolution,
          framerate: route.framerate,
          codec: route.codec,
          quality: route.quality,
          status: route.status,
          createdAt: route.createdAt.toISOString(),
          updatedAt: route.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to create route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create route',
        route: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'GetRoute')
  async getRoute(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Getting route: ${data.id}`);
      const route = await this.mediaRouterService.getRoute(data.id);

      return {
        success: true,
        message: 'Route retrieved successfully',
        route: {
          id: route.id,
          name: route.name,
          description: route.description || '',
          source_camera_id: route.sourceCameraId,
          type: route.type,
          target_url: route.targetUrl,
          stream_key: route.streamKey,
          bitrate: route.bitrate,
          resolution: route.resolution,
          framerate: route.framerate,
          codec: route.codec,
          quality: route.quality,
          status: route.status,
          settings: route.settings || {},
          tags: route.tags || [],
          created_at: route.createdAt.toISOString(),
          updated_at: route.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to get route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get route',
        route: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'ListRoutes')
  async listRoutes(data: GrpcListRoutesRequest): Promise<GrpcGenericResponse> {
    try {
      this.logger.log('gRPC: Listing routes');
      const result = await this.mediaRouterService.listRoutes({
        page: data.page,
        limit: data.limit,
        status: data.status as RouteStatus,
        type: data.type as RouteType,
        sourceCameraId: data.source_camera_id,
        search: data.search,
        sortBy: data.sort_by,
        sortOrder: data.sort_order as 'asc' | 'desc',
      });

      return {
        success: true,
        message: 'Routes retrieved successfully',
        routes: result.routes.map((route) => ({
          id: route.id,
          name: route.name,
          description: route.description || '',
          sourceCameraId: route.sourceCameraId,
          type: route.type,
          targetUrl: route.targetUrl,
          streamKey: route.streamKey,
          bitrate: route.bitrate,
          resolution: route.resolution,
          framerate: route.framerate,
          codec: route.codec,
          quality: route.quality,
          status: route.status,
          createdAt: route.createdAt.toISOString(),
          updatedAt: route.updatedAt.toISOString(),
        })),
        pagination: {
          total: result.pagination.total as number,
          page: result.pagination.page as number,
          limit: result.pagination.limit as number,
          totalPages: result.pagination.totalPages as number,
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to list routes:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list routes',
        routes: [],
        pagination: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'UpdateRoute')
  async updateRoute(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Updating route: ${data.id}`);
      const route = await this.mediaRouterService.updateRoute(data.id, {
        name: data.name,
        description: data.description,
        targetUrl: data.target_url,
        streamKey: data.stream_key,
        bitrate: data.bitrate,
        resolution: data.resolution,
        framerate: data.framerate,
        codec: data.codec,
        quality: data.quality,
        status: data.status,
        settings: data.settings,
        tags: data.tags,
      });

      return {
        success: true,
        message: 'Route updated successfully',
        route: {
          id: route.id,
          name: route.name,
          description: route.description || '',
          source_camera_id: route.sourceCameraId,
          type: route.type,
          target_url: route.targetUrl,
          stream_key: route.streamKey,
          bitrate: route.bitrate,
          resolution: route.resolution,
          framerate: route.framerate,
          codec: route.codec,
          quality: route.quality,
          status: route.status,
          settings: route.settings || {},
          tags: route.tags || [],
          created_at: route.createdAt.toISOString(),
          updated_at: route.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to update route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update route',
        route: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'DeleteRoute')
  async deleteRoute(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Deleting route: ${data.id}`);
      await this.mediaRouterService.deleteRoute(data.id);

      return {
        success: true,
        message: 'Route deleted successfully',
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to delete route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete route',
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'ActivateRoute')
  async activateRoute(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Activating route: ${data.id}`);
      const route = await this.mediaRouterService.activateRoute(data.id);

      return {
        success: true,
        message: 'Route activated successfully',
        route: {
          id: route.id,
          name: route.name,
          description: route.description || '',
          source_camera_id: route.sourceCameraId,
          type: route.type,
          target_url: route.targetUrl,
          stream_key: route.streamKey,
          bitrate: route.bitrate,
          resolution: route.resolution,
          framerate: route.framerate,
          codec: route.codec,
          quality: route.quality,
          status: route.status,
          settings: route.settings || {},
          tags: route.tags || [],
          created_at: route.createdAt.toISOString(),
          updated_at: route.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to activate route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to activate route',
        route: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'DeactivateRoute')
  async deactivateRoute(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Deactivating route: ${data.id}`);
      const route = await this.mediaRouterService.deactivateRoute(data.id);

      return {
        success: true,
        message: 'Route deactivated successfully',
        route: {
          id: route.id,
          name: route.name,
          description: route.description || '',
          source_camera_id: route.sourceCameraId,
          type: route.type,
          target_url: route.targetUrl,
          stream_key: route.streamKey,
          bitrate: route.bitrate,
          resolution: route.resolution,
          framerate: route.framerate,
          codec: route.codec,
          quality: route.quality,
          status: route.status,
          settings: route.settings || {},
          tags: route.tags || [],
          created_at: route.createdAt.toISOString(),
          updated_at: route.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to deactivate route:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to deactivate route',
        route: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'GetRouteStatus')
  async getRouteStatus(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Getting route status: ${data.id}`);
      const status = await this.mediaRouterService.getRouteStatus(data.id);

      return {
        success: true,
        message: 'Route status retrieved successfully',
        id: status.id,
        status: status.status,
        last_checked: status.lastChecked.toISOString(),
        metrics: status.metrics || {},
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to get route status:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get route status',
        id: data.id,
        status: 0,
        last_checked: new Date().toISOString(),
        metrics: {},
      };
    }
  }

  // 스트림 관리
  @GrpcMethod('MediaRouterService', 'CreateStream')
  async createStream(data: GrpcCreateStreamRequest): Promise<GrpcCreateStreamResponse> {
    try {
      this.logger.log(`gRPC: Creating stream: ${data.name}`);
      const stream = await this.streamService.createStream({
        name: data.name,
        description: data.description,
        cameraId: data.camera_id,
        type: data.type as StreamType,
        streamUrl: data.stream_url,
        streamKey: data.stream_key,
        bitrate: data.bitrate,
        resolution: data.resolution,
        framerate: data.framerate,
        codec: data.codec,
        quality: data.quality,
        autoStart: data.auto_start,
        recording: data.recording,
        settings: data.settings,
        tags: data.tags,
      });

      return {
        success: true,
        message: 'Stream created successfully',
        stream: {
          id: stream.id,
          name: stream.name,
          description: stream.description || '',
          cameraId: stream.cameraId,
          routeId: stream.routeId || '',
          type: stream.type,
          streamUrl: stream.streamUrl,
          streamKey: stream.streamKey,
          bitrate: stream.bitrate,
          resolution: stream.resolution,
          framerate: stream.framerate,
          codec: stream.codec,
          quality: stream.quality,
          status: stream.status,
          recording: stream.recording,
          createdAt: stream.createdAt.toISOString(),
          updatedAt: stream.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to create stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to create stream',
        stream: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'GetStream')
  async getStream(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Getting stream: ${data.id}`);
      const stream = await this.streamService.getStream(data.id);

      return {
        success: true,
        message: 'Stream retrieved successfully',
        stream: {
          id: stream.id,
          name: stream.name,
          description: stream.description || '',
          camera_id: stream.cameraId,
          route_id: stream.routeId || '',
          type: stream.type,
          stream_url: stream.streamUrl,
          stream_key: stream.streamKey,
          bitrate: stream.bitrate,
          resolution: stream.resolution,
          framerate: stream.framerate,
          codec: stream.codec,
          quality: stream.quality,
          status: stream.status,
          auto_start: stream.autoStart,
          recording: stream.recording,
          settings: stream.settings || {},
          tags: stream.tags || [],
          created_at: stream.createdAt.toISOString(),
          updated_at: stream.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to get stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get stream',
        stream: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'ListStreams')
  async listStreams(data: any): Promise<any> {
    try {
      this.logger.log('gRPC: Listing streams');
      const result = await this.streamService.listStreams({
        page: data.page,
        limit: data.limit,
        status: data.status,
        type: data.type,
        cameraId: data.camera_id,
        search: data.search,
        sortBy: data.sort_by,
        sortOrder: data.sort_order,
      });

      return {
        success: true,
        message: 'Streams retrieved successfully',
        streams: result.streams.map((stream) => ({
          id: stream.id,
          name: stream.name,
          description: stream.description || '',
          camera_id: stream.cameraId,
          route_id: stream.routeId || '',
          type: stream.type,
          stream_url: stream.streamUrl,
          stream_key: stream.streamKey,
          bitrate: stream.bitrate,
          resolution: stream.resolution,
          framerate: stream.framerate,
          codec: stream.codec,
          quality: stream.quality,
          status: stream.status,
          auto_start: stream.autoStart,
          recording: stream.recording,
          settings: stream.settings || {},
          tags: stream.tags || [],
          created_at: stream.createdAt.toISOString(),
          updated_at: stream.updatedAt.toISOString(),
        })),
        pagination: {
          total: result.pagination.total as number,
          page: result.pagination.page as number,
          limit: result.pagination.limit as number,
          totalPages: result.pagination.totalPages as number,
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to list streams:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to list streams',
        streams: [],
        pagination: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'UpdateStream')
  async updateStream(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Updating stream: ${data.id}`);
      const stream = await this.streamService.updateStream(data.id, {
        name: data.name,
        description: data.description,
        streamUrl: data.stream_url,
        streamKey: data.stream_key,
        bitrate: data.bitrate,
        resolution: data.resolution,
        framerate: data.framerate,
        codec: data.codec,
        quality: data.quality,
        status: data.status,
        recording: data.recording,
        settings: data.settings,
        tags: data.tags,
      });

      return {
        success: true,
        message: 'Stream updated successfully',
        stream: {
          id: stream.id,
          name: stream.name,
          description: stream.description || '',
          camera_id: stream.cameraId,
          route_id: stream.routeId || '',
          type: stream.type,
          stream_url: stream.streamUrl,
          stream_key: stream.streamKey,
          bitrate: stream.bitrate,
          resolution: stream.resolution,
          framerate: stream.framerate,
          codec: stream.codec,
          quality: stream.quality,
          status: stream.status,
          auto_start: stream.autoStart,
          recording: stream.recording,
          settings: stream.settings || {},
          tags: stream.tags || [],
          created_at: stream.createdAt.toISOString(),
          updated_at: stream.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to update stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to update stream',
        stream: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'DeleteStream')
  async deleteStream(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Deleting stream: ${data.id}`);
      await this.streamService.deleteStream(data.id);

      return {
        success: true,
        message: 'Stream deleted successfully',
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to delete stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to delete stream',
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'StartStream')
  async startStream(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Starting stream: ${data.id}`);
      const stream = await this.streamService.startStream(data.id);

      return {
        success: true,
        message: 'Stream started successfully',
        stream: {
          id: stream.id,
          name: stream.name,
          description: stream.description || '',
          camera_id: stream.cameraId,
          route_id: stream.routeId || '',
          type: stream.type,
          stream_url: stream.streamUrl,
          stream_key: stream.streamKey,
          bitrate: stream.bitrate,
          resolution: stream.resolution,
          framerate: stream.framerate,
          codec: stream.codec,
          quality: stream.quality,
          status: stream.status,
          auto_start: stream.autoStart,
          recording: stream.recording,
          settings: stream.settings || {},
          tags: stream.tags || [],
          created_at: stream.createdAt.toISOString(),
          updated_at: stream.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to start stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to start stream',
        stream: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'StopStream')
  async stopStream(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Stopping stream: ${data.id}`);
      const stream = await this.streamService.stopStream(data.id);

      return {
        success: true,
        message: 'Stream stopped successfully',
        stream: {
          id: stream.id,
          name: stream.name,
          description: stream.description || '',
          camera_id: stream.cameraId,
          route_id: stream.routeId || '',
          type: stream.type,
          stream_url: stream.streamUrl,
          stream_key: stream.streamKey,
          bitrate: stream.bitrate,
          resolution: stream.resolution,
          framerate: stream.framerate,
          codec: stream.codec,
          quality: stream.quality,
          status: stream.status,
          auto_start: stream.autoStart,
          recording: stream.recording,
          settings: stream.settings || {},
          tags: stream.tags || [],
          created_at: stream.createdAt.toISOString(),
          updated_at: stream.updatedAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to stop stream:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to stop stream',
        stream: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'GetStreamStatus')
  async getStreamStatus(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Getting stream status: ${data.id}`);
      const status = await this.streamService.getStreamStatus(data.id);

      return {
        success: true,
        message: 'Stream status retrieved successfully',
        id: status.id,
        status: status.status,
        last_checked: status.lastChecked.toISOString(),
        metrics: status.metrics || {},
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to get stream status:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get stream status',
        id: data.id,
        status: 0,
        last_checked: new Date().toISOString(),
        metrics: {},
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'GetStreamMetrics')
  async getStreamMetrics(data: any): Promise<any> {
    try {
      this.logger.log(`gRPC: Getting stream metrics: ${data.id}`);
      const metrics = await this.streamService.getStreamMetrics(data.id, data.period);

      return {
        success: true,
        message: 'Stream metrics retrieved successfully',
        metrics: {
          id: metrics.id,
          stream_id: metrics.id,
          timestamp: metrics.lastActivity.toISOString(),
          bitrate: metrics.bitrate,
          framerate: metrics.framerate,
          resolution: metrics.resolution,
          quality: metrics.quality,
          viewers: metrics.viewers,
          uptime: metrics.uptime,
          last_activity: metrics.lastActivity.toISOString(),
          created_at: new Date().toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to get stream metrics:', error);
      return {
        success: false,
        message: (error as Error).message || 'Failed to get stream metrics',
        metrics: undefined,
      };
    }
  }

  @GrpcMethod('MediaRouterService', 'HealthCheck')
  async healthCheck(data: any): Promise<any> {
    try {
      this.logger.log('gRPC: Health check requested');
      return {
        success: true,
        message: 'Media Router service is healthy',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'healthy',
      };
    } catch (error) {
      this.logger.error('gRPC: Health check failed:', error);
      return {
        success: false,
        message: 'Media Router service is unhealthy',
        timestamp: new Date().toISOString(),
        service: 'api-media-router',
        version: '1.0.0',
        status: 'unhealthy',
      };
    }
  }
}
