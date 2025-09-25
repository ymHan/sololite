import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MediaRouterService } from '../services/media-router.service';
import { Route } from '@libs/entities/media-router-service/route.entity';
import { ConfigService } from '@nestjs/config';
import { CreateRouteDto, UpdateRouteDto } from '../dto/route.dto';

describe('MediaRouterService - Database Tests', () => {
  let service: MediaRouterService;
  let routeRepository: Repository<Route>;
  let configService: ConfigService;

  const mockRouteRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    count: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaRouterService,
        {
          provide: getRepositoryToken(Route),
          useValue: mockRouteRepository,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: 'DataSource',
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<MediaRouterService>(MediaRouterService);
    routeRepository = module.get<Repository<Route>>(getRepositoryToken(Route));
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createRoute', () => {
    it('should create and save a route', async () => {
      const createRouteDto: CreateRouteDto = {
        name: 'Test Route',
        sourceCameraId: 'cam1',
        type: 'LIVE',
        status: 'ACTIVE',
      };
      const newRoute = {
        id: '1',
        ...createRouteDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockRouteRepository.create.mockReturnValue(newRoute);
      mockRouteRepository.save.mockResolvedValue(newRoute);

      const result = await service.createRoute(createRouteDto);
      expect(result).toEqual(newRoute);
      expect(mockRouteRepository.create).toHaveBeenCalledWith(createRouteDto);
      expect(mockRouteRepository.save).toHaveBeenCalledWith(newRoute);
    });
  });

  describe('getRoute', () => {
    it('should return a route if found', async () => {
      const route = { id: '1', name: 'Test Route' };
      mockRouteRepository.findOne.mockResolvedValue(route);

      const result = await service.getRoute('1');
      expect(result).toEqual(route);
      expect(mockRouteRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('should return null if route not found', async () => {
      mockRouteRepository.findOne.mockResolvedValue(null);

      const result = await service.getRoute('2');
      expect(result).toBeNull();
    });
  });

  describe('listRoutes', () => {
    it('should return a list of routes and total count', async () => {
      const routes = [{ id: '1', name: 'Test Route' }];
      mockRouteRepository.find.mockResolvedValue(routes);
      mockRouteRepository.count.mockResolvedValue(1);

      const result = await service.listRoutes({});
      expect(result.routes).toEqual(routes);
      expect(result.total).toBe(1);
      expect(mockRouteRepository.find).toHaveBeenCalled();
      expect(mockRouteRepository.count).toHaveBeenCalled();
    });
  });

  describe('updateRoute', () => {
    it('should update a route', async () => {
      const updateRouteDto: UpdateRouteDto = { name: 'Updated Route' };
      const existingRoute = {
        id: '1',
        name: 'Test Route',
        save: jest.fn().mockResolvedValue(true),
      };
      const updatedRoute = { ...existingRoute, name: 'Updated Route' };

      mockRouteRepository.findOne.mockResolvedValue(existingRoute);
      mockRouteRepository.save.mockResolvedValue(updatedRoute);

      const result = await service.updateRoute('1', updateRouteDto);
      expect(result).toEqual(updatedRoute);
      expect(mockRouteRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
      expect(mockRouteRepository.save).toHaveBeenCalledWith({ ...existingRoute, ...updateRouteDto });
    });

    it('should return null if route not found for update', async () => {
      mockRouteRepository.findOne.mockResolvedValue(null);

      const result = await service.updateRoute('2', { name: 'Updated Route' });
      expect(result).toBeNull();
    });
  });

  describe('deleteRoute', () => {
    it('should soft delete a route', async () => {
      mockRouteRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.deleteRoute('1');
      expect(mockRouteRepository.softDelete).toHaveBeenCalledWith('1');
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockRouteRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getRoute('test-route')).rejects.toThrow('Database error');
    });

    it('should handle route creation errors gracefully', async () => {
      mockRouteRepository.create.mockRejectedValue(new Error('Route creation failed'));

      await expect(service.createRoute({ name: 'test', sourceCameraId: 'cam1', type: 'LIVE', status: 'ACTIVE' })).rejects.toThrow('Route creation failed');
    });

    it('should handle route update errors gracefully', async () => {
      mockRouteRepository.findOne.mockRejectedValue(new Error('Route update failed'));

      await expect(service.updateRoute('test-route', { name: 'Updated' })).rejects.toThrow('Route update failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent route operations', async () => {
      const route = { id: '1', name: 'Test Route' };
      mockRouteRepository.findOne.mockResolvedValue(route);

      const operations = [
        service.getRoute('1'),
        service.getRoute('1'),
        service.getRoute('1'),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(route);
      });
    });

    it('should handle large route lists efficiently', async () => {
      const largeRouteList = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i}`,
        name: `route-${i}`,
        sourceCameraId: `cam${i}`,
      }));
      mockRouteRepository.find.mockResolvedValue(largeRouteList);
      mockRouteRepository.count.mockResolvedValue(1000);

      const start = Date.now();
      const result = await service.listRoutes({});
      const duration = Date.now() - start;

      expect(result.routes).toHaveLength(1000);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});