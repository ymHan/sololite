import { Test, TestingModule } from '@nestjs/testing';
import { MediaRouterService } from '../services/media-router.service';
import { ConfigService } from '@nestjs/config';
import { CreateRouteDto, UpdateRouteDto } from '../dto/route.dto';

describe('MediaRouterService', () => {
  let service: MediaRouterService;
  let configService: ConfigService;

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaRouterService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<MediaRouterService>(MediaRouterService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createRoute', () => {
    it('should create a new route', async () => {
      const createRouteDto: CreateRouteDto = {
        name: 'Test Route',
        description: 'Test Description',
        sourceCameraId: 'camera-1',
        type: 'rtmp',
        targetUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        settings: {},
        tags: ['test'],
      };

      const result = await service.createRoute(createRouteDto);

      expect(result).toBeDefined();
      expect(result.name).toBe(createRouteDto.name);
      expect(result.sourceCameraId).toBe(createRouteDto.sourceCameraId);
      expect(result.type).toBe(createRouteDto.type);
    });
  });

  describe('getRoute', () => {
    it('should return a route by id', async () => {
      // First create a route
      const createRouteDto: CreateRouteDto = {
        name: 'Test Route',
        sourceCameraId: 'camera-1',
        type: 'rtmp',
        targetUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
      };

      const createdRoute = await service.createRoute(createRouteDto);
      const result = await service.getRoute(createdRoute.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(createdRoute.id);
      expect(result.name).toBe(createRouteDto.name);
    });

    it('should throw NotFoundException when route not found', async () => {
      await expect(service.getRoute('non-existent-id')).rejects.toThrow();
    });
  });

  describe('listRoutes', () => {
    it('should return paginated routes', async () => {
      // Create some test routes
      const createRouteDto: CreateRouteDto = {
        name: 'Test Route',
        sourceCameraId: 'camera-1',
        type: 'rtmp',
        targetUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
      };

      await service.createRoute(createRouteDto);

      const result = await service.listRoutes({ page: 1, limit: 10 });

      expect(result).toBeDefined();
      expect(result.routes).toBeDefined();
      expect(Array.isArray(result.routes)).toBe(true);
      expect(result.pagination).toBeDefined();
      expect(result.pagination.total).toBeGreaterThanOrEqual(1);
    });
  });

  describe('updateRoute', () => {
    it('should update an existing route', async () => {
      const createRouteDto: CreateRouteDto = {
        name: 'Original Route',
        sourceCameraId: 'camera-1',
        type: 'rtmp',
        targetUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
      };

      const createdRoute = await service.createRoute(createRouteDto);
      const updateRouteDto: UpdateRouteDto = {
        name: 'Updated Route',
        bitrate: 3000,
      };

      const result = await service.updateRoute(createdRoute.id, updateRouteDto);

      expect(result).toBeDefined();
      expect(result.name).toBe(updateRouteDto.name);
      expect(result.bitrate).toBe(updateRouteDto.bitrate);
    });

    it('should throw NotFoundException when route not found', async () => {
      const updateRouteDto: UpdateRouteDto = {
        name: 'Updated Route',
      };

      await expect(service.updateRoute('non-existent-id', updateRouteDto)).rejects.toThrow();
    });
  });

  describe('deleteRoute', () => {
    it('should delete a route', async () => {
      const createRouteDto: CreateRouteDto = {
        name: 'Test Route',
        sourceCameraId: 'camera-1',
        type: 'rtmp',
        targetUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
      };

      const createdRoute = await service.createRoute(createRouteDto);
      await service.deleteRoute(createdRoute.id);

      await expect(service.getRoute(createdRoute.id)).rejects.toThrow();
    });
  });

  describe('route health check', () => {
    it('should check route health', async () => {
      const createRouteDto: CreateRouteDto = {
        name: 'Test Route',
        sourceCameraId: 'camera-1',
        type: 'rtmp',
        targetUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
      };

      const createdRoute = await service.createRoute(createRouteDto);
      const result = await service.checkRouteHealth(createdRoute.id);

      expect(result).toBeDefined();
      expect(result.status).toBeDefined();
    });
  });
});