import { Test, TestingModule } from '@nestjs/testing';
import { MediaRouterController } from '../controllers/media-router.controller';
import { MediaRouterService } from '../services/media-router.service';

describe('MediaRouterController', () => {
  let controller: MediaRouterController;
  let service: MediaRouterService;

  const mockMediaRouterService = {
    createRoute: jest.fn(),
    getRoute: jest.fn(),
    listRoutes: jest.fn(),
    updateRoute: jest.fn(),
    deleteRoute: jest.fn(),
    getRouteStatus: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaRouterController],
      providers: [
        {
          provide: MediaRouterService,
          useValue: mockMediaRouterService,
        },
      ],
    }).compile();

    controller = module.get<MediaRouterController>(MediaRouterController);
    service = module.get<MediaRouterService>(MediaRouterService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createRoute', () => {
    it('should create a new media route', async () => {
      const createRouteDto = {
        name: 'Test Route',
        sourceCameraId: 'camera123',
        destinationUrl: 'rtmp://example.com/stream',
        type: 'LIVE',
      };

      const expectedResponse = {
        id: 'route123',
        ...createRouteDto,
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      mockMediaRouterService.createRoute.mockResolvedValue(expectedResponse);

      const result = await controller.createRoute(createRouteDto);

      expect(result).toEqual(expectedResponse);
      expect(mockMediaRouterService.createRoute).toHaveBeenCalledWith(createRouteDto);
    });
  });

  describe('getRoute', () => {
    it('should return route by id', async () => {
      const routeId = 'route123';
      const expectedResponse = {
        id: routeId,
        name: 'Test Route',
        status: 'ACTIVE',
        type: 'LIVE',
      };

      mockMediaRouterService.getRoute.mockResolvedValue(expectedResponse);

      const result = await controller.getRoute(routeId);

      expect(result).toEqual(expectedResponse);
      expect(mockMediaRouterService.getRoute).toHaveBeenCalledWith(routeId);
    });
  });

  describe('listRoutes', () => {
    it('should return paginated list of routes', async () => {
      const listRoutesDto = { page: 1, limit: 10, status: 'ACTIVE' };
      const expectedResponse = {
        routes: [
          { id: 'route1', name: 'Route 1', status: 'ACTIVE' },
          { id: 'route2', name: 'Route 2', status: 'ACTIVE' },
        ],
        total: 2,
      };

      mockMediaRouterService.listRoutes.mockResolvedValue(expectedResponse);

      const result = await controller.listRoutes(listRoutesDto);

      expect(result).toEqual(expectedResponse);
      expect(mockMediaRouterService.listRoutes).toHaveBeenCalledWith(listRoutesDto);
    });
  });

  describe('updateRoute', () => {
    it('should update route', async () => {
      const routeId = 'route123';
      const updateRouteDto = {
        name: 'Updated Route',
        destinationUrl: 'rtmp://example.com/updated',
      };

      const expectedResponse = {
        id: routeId,
        ...updateRouteDto,
        status: 'ACTIVE',
        updatedAt: new Date(),
      };

      mockMediaRouterService.updateRoute.mockResolvedValue(expectedResponse);

      const result = await controller.updateRoute(routeId, updateRouteDto);

      expect(result).toEqual(expectedResponse);
      expect(mockMediaRouterService.updateRoute).toHaveBeenCalledWith(routeId, updateRouteDto);
    });
  });

  describe('deleteRoute', () => {
    it('should delete route', async () => {
      const routeId = 'route123';
      const expectedResponse = { message: 'Route deleted successfully' };

      mockMediaRouterService.deleteRoute.mockResolvedValue(expectedResponse);

      const result = await controller.deleteRoute(routeId);

      expect(result).toEqual(expectedResponse);
      expect(mockMediaRouterService.deleteRoute).toHaveBeenCalledWith(routeId);
    });
  });

  describe('getRouteStatus', () => {
    it('should return route status', async () => {
      const routeId = 'route123';
      const expectedResponse = {
        id: routeId,
        status: 'ACTIVE',
        health: 'healthy',
        lastChecked: new Date(),
      };

      mockMediaRouterService.getRouteStatus.mockResolvedValue(expectedResponse);

      const result = await controller.getRouteStatus(routeId);

      expect(result).toEqual(expectedResponse);
      expect(mockMediaRouterService.getRouteStatus).toHaveBeenCalledWith(routeId);
    });
  });
});
