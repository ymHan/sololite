import { Test, TestingModule } from '@nestjs/testing';
import { MediaRouterGrpcController } from '../controllers/media-router-grpc.controller';
import { MediaRouterService } from '../services/media-router.service';
import { StreamService } from '../services/stream.service';

describe('MediaRouterGrpcController', () => {
  let controller: MediaRouterGrpcController;
  let mediaRouterService: MediaRouterService;
  let streamService: StreamService;

  const mockMediaRouterService = {
    createRoute: jest.fn(),
    getRoute: jest.fn(),
    listRoutes: jest.fn(),
    updateRoute: jest.fn(),
    deleteRoute: jest.fn(),
    getRouteStatus: jest.fn(),
  };

  const mockStreamService = {
    createStream: jest.fn(),
    getStream: jest.fn(),
    listStreams: jest.fn(),
    updateStream: jest.fn(),
    deleteStream: jest.fn(),
    startStream: jest.fn(),
    stopStream: jest.fn(),
    getStreamStatus: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaRouterGrpcController],
      providers: [
        {
          provide: MediaRouterService,
          useValue: mockMediaRouterService,
        },
        {
          provide: StreamService,
          useValue: mockStreamService,
        },
      ],
    }).compile();

    controller = module.get<MediaRouterGrpcController>(MediaRouterGrpcController);
    mediaRouterService = module.get<MediaRouterService>(MediaRouterService);
    streamService = module.get<StreamService>(StreamService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createRoute', () => {
    it('should create a new media route', async () => {
      const grpcRequest = {
        name: 'Test Route',
        source_camera_id: 'camera123',
        destination_url: 'rtmp://example.com/stream',
        type: 'LIVE',
        description: 'Test description',
      };

      const mockRoute = {
        id: 'route123',
        name: 'Test Route',
        sourceCameraId: 'camera123',
        destinationUrl: 'rtmp://example.com/stream',
        type: 'LIVE',
        description: 'Test description',
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      mockMediaRouterService.createRoute.mockResolvedValue(mockRoute);

      const result = await controller.createRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('route');
      expect(result.success).toBe(true);
      expect(result.route).toEqual(mockRoute);
    });

    it('should handle route creation failure', async () => {
      const grpcRequest = {
        name: 'Test Route',
        source_camera_id: 'camera123',
        destination_url: 'rtmp://example.com/stream',
        type: 'LIVE',
      };

      mockMediaRouterService.createRoute.mockRejectedValue(new Error('Route creation failed'));

      const result = await controller.createRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Route creation failed');
    });
  });

  describe('getRoute', () => {
    it('should return route by id', async () => {
      const grpcRequest = { id: 'route123' };
      const mockRoute = {
        id: 'route123',
        name: 'Test Route',
        sourceCameraId: 'camera123',
        destinationUrl: 'rtmp://example.com/stream',
        type: 'LIVE',
        status: 'ACTIVE',
      };

      mockMediaRouterService.getRoute.mockResolvedValue(mockRoute);

      const result = await controller.getRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('route');
      expect(result.success).toBe(true);
      expect(result.route).toEqual(mockRoute);
    });

    it('should return null for non-existent route', async () => {
      const grpcRequest = { id: 'non-existent' };

      mockMediaRouterService.getRoute.mockResolvedValue(null);

      const result = await controller.getRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('route');
      expect(result.success).toBe(false);
      expect(result.route).toBeNull();
    });
  });

  describe('listRoutes', () => {
    it('should return paginated list of routes', async () => {
      const grpcRequest = {
        page: 1,
        limit: 10,
        status: 'ACTIVE',
        type: 'LIVE',
        source_camera_id: 'camera123',
        sort_by: 'createdAt',
        sort_order: 'desc',
      };

      const mockRoutes = [
        { id: 'route1', name: 'Route 1', status: 'ACTIVE' },
        { id: 'route2', name: 'Route 2', status: 'ACTIVE' },
      ];

      const mockResult = {
        routes: mockRoutes,
        total: 2,
        page: 1,
        limit: 10,
      };

      mockMediaRouterService.listRoutes.mockResolvedValue(mockResult);

      const result = await controller.listRoutes(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('routes');
      expect(result).toHaveProperty('pagination');
      expect(result.success).toBe(true);
      expect(result.routes).toEqual(mockRoutes);
      expect(result.pagination.total).toBe(2);
    });

    it('should handle empty results', async () => {
      const grpcRequest = { page: 1, limit: 10 };

      const mockResult = {
        routes: [],
        total: 0,
        page: 1,
        limit: 10,
      };

      mockMediaRouterService.listRoutes.mockResolvedValue(mockResult);

      const result = await controller.listRoutes(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('routes');
      expect(result.success).toBe(true);
      expect(result.routes).toEqual([]);
    });
  });

  describe('updateRoute', () => {
    it('should update route', async () => {
      const grpcRequest = {
        id: 'route123',
        name: 'Updated Route',
        destination_url: 'rtmp://example.com/updated',
      };

      const mockUpdatedRoute = {
        id: 'route123',
        name: 'Updated Route',
        destinationUrl: 'rtmp://example.com/updated',
        status: 'ACTIVE',
        updatedAt: new Date(),
      };

      mockMediaRouterService.updateRoute.mockResolvedValue(mockUpdatedRoute);

      const result = await controller.updateRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('route');
      expect(result.success).toBe(true);
      expect(result.route).toEqual(mockUpdatedRoute);
    });

    it('should handle update failure', async () => {
      const grpcRequest = {
        id: 'route123',
        name: 'Updated Route',
      };

      mockMediaRouterService.updateRoute.mockRejectedValue(new Error('Update failed'));

      const result = await controller.updateRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Update failed');
    });
  });

  describe('deleteRoute', () => {
    it('should delete route', async () => {
      const grpcRequest = { id: 'route123' };

      mockMediaRouterService.deleteRoute.mockResolvedValue({ message: 'Route deleted successfully' });

      const result = await controller.deleteRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('message');
      expect(result.success).toBe(true);
      expect(result.message).toBe('Route deleted successfully');
    });

    it('should handle delete failure', async () => {
      const grpcRequest = { id: 'route123' };

      mockMediaRouterService.deleteRoute.mockRejectedValue(new Error('Delete failed'));

      const result = await controller.deleteRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Delete failed');
    });
  });

  describe('createStream', () => {
    it('should create a new stream', async () => {
      const grpcRequest = {
        name: 'Test Stream',
        route_id: 'route123',
        type: 'RTMP',
        url: 'rtmp://example.com/stream',
        description: 'Test description',
      };

      const mockStream = {
        id: 'stream123',
        name: 'Test Stream',
        routeId: 'route123',
        type: 'RTMP',
        url: 'rtmp://example.com/stream',
        description: 'Test description',
        status: 'CREATED',
        createdAt: new Date(),
      };

      mockStreamService.createStream.mockResolvedValue(mockStream);

      const result = await controller.createStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('stream');
      expect(result.success).toBe(true);
      expect(result.stream).toEqual(mockStream);
    });

    it('should handle stream creation failure', async () => {
      const grpcRequest = {
        name: 'Test Stream',
        route_id: 'route123',
        type: 'RTMP',
        url: 'rtmp://example.com/stream',
      };

      mockStreamService.createStream.mockRejectedValue(new Error('Stream creation failed'));

      const result = await controller.createStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Stream creation failed');
    });
  });

  describe('getStream', () => {
    it('should return stream by id', async () => {
      const grpcRequest = { id: 'stream123' };
      const mockStream = {
        id: 'stream123',
        name: 'Test Stream',
        routeId: 'route123',
        type: 'RTMP',
        status: 'ACTIVE',
      };

      mockStreamService.getStream.mockResolvedValue(mockStream);

      const result = await controller.getStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('stream');
      expect(result.success).toBe(true);
      expect(result.stream).toEqual(mockStream);
    });

    it('should return null for non-existent stream', async () => {
      const grpcRequest = { id: 'non-existent' };

      mockStreamService.getStream.mockResolvedValue(null);

      const result = await controller.getStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('stream');
      expect(result.success).toBe(false);
      expect(result.stream).toBeNull();
    });
  });

  describe('listStreams', () => {
    it('should return paginated list of streams', async () => {
      const grpcRequest = {
        route_id: 'route123',
        page: 1,
        limit: 10,
        status: 'ACTIVE',
        type: 'RTMP',
        sort_by: 'createdAt',
        sort_order: 'desc',
      };

      const mockStreams = [
        { id: 'stream1', name: 'Stream 1', status: 'ACTIVE' },
        { id: 'stream2', name: 'Stream 2', status: 'ACTIVE' },
      ];

      const mockResult = {
        streams: mockStreams,
        total: 2,
        page: 1,
        limit: 10,
      };

      mockStreamService.listStreams.mockResolvedValue(mockResult);

      const result = await controller.listStreams(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('streams');
      expect(result).toHaveProperty('pagination');
      expect(result.success).toBe(true);
      expect(result.streams).toEqual(mockStreams);
      expect(result.pagination.total).toBe(2);
    });

    it('should handle empty results', async () => {
      const grpcRequest = { page: 1, limit: 10 };

      const mockResult = {
        streams: [],
        total: 0,
        page: 1,
        limit: 10,
      };

      mockStreamService.listStreams.mockResolvedValue(mockResult);

      const result = await controller.listStreams(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('streams');
      expect(result.success).toBe(true);
      expect(result.streams).toEqual([]);
    });
  });

  describe('startStream', () => {
    it('should start stream', async () => {
      const grpcRequest = { id: 'stream123' };

      mockStreamService.startStream.mockResolvedValue({ message: 'Stream started successfully' });

      const result = await controller.startStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('message');
      expect(result.success).toBe(true);
      expect(result.message).toBe('Stream started successfully');
    });

    it('should handle start failure', async () => {
      const grpcRequest = { id: 'stream123' };

      mockStreamService.startStream.mockRejectedValue(new Error('Start failed'));

      const result = await controller.startStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Start failed');
    });
  });

  describe('stopStream', () => {
    it('should stop stream', async () => {
      const grpcRequest = { id: 'stream123' };

      mockStreamService.stopStream.mockResolvedValue({ message: 'Stream stopped successfully' });

      const result = await controller.stopStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('message');
      expect(result.success).toBe(true);
      expect(result.message).toBe('Stream stopped successfully');
    });

    it('should handle stop failure', async () => {
      const grpcRequest = { id: 'stream123' };

      mockStreamService.stopStream.mockRejectedValue(new Error('Stop failed'));

      const result = await controller.stopStream(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Stop failed');
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      const grpcRequest = {
        name: 'Test Route',
        source_camera_id: 'camera123',
        destination_url: 'rtmp://example.com/stream',
        type: 'LIVE',
      };

      mockMediaRouterService.createRoute.mockRejectedValue(new Error('Service error'));

      const result = await controller.createRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Service error');
    });

    it('should handle validation errors gracefully', async () => {
      const grpcRequest = {
        name: '',
        source_camera_id: 'camera123',
        destination_url: 'rtmp://example.com/stream',
        type: 'LIVE',
      };

      mockMediaRouterService.createRoute.mockRejectedValue(new Error('Validation failed'));

      const result = await controller.createRoute(grpcRequest);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Validation failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent gRPC requests', async () => {
      const grpcRequest = {
        name: 'Test Route',
        source_camera_id: 'camera123',
        destination_url: 'rtmp://example.com/stream',
        type: 'LIVE',
      };

      const mockRoute = {
        id: 'route123',
        name: 'Test Route',
        sourceCameraId: 'camera123',
        destinationUrl: 'rtmp://example.com/stream',
        type: 'LIVE',
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      mockMediaRouterService.createRoute.mockResolvedValue(mockRoute);

      const operations = Array.from({ length: 100 }, () => controller.createRoute(grpcRequest));

      const results = await Promise.all(operations);

      expect(results).toHaveLength(100);
      results.forEach(result => {
        expect(result).toHaveProperty('success');
        expect(result.success).toBe(true);
      });
    });

    it('should handle high volume gRPC requests', async () => {
      const grpcRequest = {
        name: 'Test Route',
        source_camera_id: 'camera123',
        destination_url: 'rtmp://example.com/stream',
        type: 'LIVE',
      };

      const mockRoute = {
        id: 'route123',
        name: 'Test Route',
        sourceCameraId: 'camera123',
        destinationUrl: 'rtmp://example.com/stream',
        type: 'LIVE',
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      mockMediaRouterService.createRoute.mockResolvedValue(mockRoute);

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await controller.createRoute(grpcRequest);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(10000); // Should complete within 10 seconds
    });
  });
});
