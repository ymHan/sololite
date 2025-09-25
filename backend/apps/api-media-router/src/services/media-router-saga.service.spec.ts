import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MediaRouterSagaService } from '../services/media-router-saga.service';
import { MediaRouterService } from '../services/media-router.service';
import { StreamService } from '../services/stream.service';
import { SagaOrchestrator } from '../services/saga-orchestrator.service';

describe('MediaRouterSagaService - Database Tests', () => {
  let service: MediaRouterSagaService;
  let mediaRouterService: MediaRouterService;
  let streamService: StreamService;
  let sagaOrchestrator: SagaOrchestrator;

  const mockMediaRouterService = {
    createRoute: jest.fn(),
    getRoute: jest.fn(),
    updateRoute: jest.fn(),
    deleteRoute: jest.fn(),
  };

  const mockStreamService = {
    createStream: jest.fn(),
    getStream: jest.fn(),
    updateStream: jest.fn(),
    deleteStream: jest.fn(),
  };

  const mockSagaOrchestrator = {
    executeSaga: jest.fn(),
    getSagaStatus: jest.fn(),
    retryFailedSaga: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaRouterSagaService,
        {
          provide: MediaRouterService,
          useValue: mockMediaRouterService,
        },
        {
          provide: StreamService,
          useValue: mockStreamService,
        },
        {
          provide: SagaOrchestrator,
          useValue: mockSagaOrchestrator,
        },
      ],
    }).compile();

    service = module.get<MediaRouterSagaService>(MediaRouterSagaService);
    mediaRouterService = module.get<MediaRouterService>(MediaRouterService);
    streamService = module.get<StreamService>(StreamService);
    sagaOrchestrator = module.get<SagaOrchestrator>(SagaOrchestrator);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createRouteWithStream', () => {
    it('should create route and stream using saga', async () => {
      const routeData = {
        name: 'Test Route',
        sourceCameraId: 'cam1',
        type: 'LIVE',
        status: 'ACTIVE',
      };
      const streamData = {
        name: 'Test Stream',
        type: 'RTMP',
        status: 'CREATED',
      };
      const sagaResult = {
        route: { id: '1', ...routeData },
        stream: { id: '1', ...streamData, routeId: '1' },
      };

      mockSagaOrchestrator.executeSaga.mockResolvedValue(sagaResult);

      const result = await service.createRouteWithStream(routeData, streamData);
      expect(result).toEqual(sagaResult);
      expect(mockSagaOrchestrator.executeSaga).toHaveBeenCalledWith(
        'createRouteWithStream',
        expect.objectContaining({
          routeData,
          streamData,
        })
      );
    });
  });

  describe('createRoute', () => {
    it('should create a route', async () => {
      const routeData = {
        name: 'Test Route',
        sourceCameraId: 'cam1',
        type: 'LIVE',
        status: 'ACTIVE',
      };
      const createdRoute = { id: '1', ...routeData };
      mockMediaRouterService.createRoute.mockResolvedValue(createdRoute);

      const result = await service.createRoute(routeData);
      expect(result).toEqual(createdRoute);
      expect(mockMediaRouterService.createRoute).toHaveBeenCalledWith(routeData);
    });
  });

  describe('createStream', () => {
    it('should create a stream', async () => {
      const streamData = {
        name: 'Test Stream',
        routeId: 'route1',
        type: 'RTMP',
        status: 'CREATED',
      };
      const createdStream = { id: '1', ...streamData };
      mockStreamService.createStream.mockResolvedValue(createdStream);

      const result = await service.createStream(streamData);
      expect(result).toEqual(createdStream);
      expect(mockStreamService.createStream).toHaveBeenCalledWith(streamData);
    });
  });

  describe('getRoute', () => {
    it('should return a route if found', async () => {
      const route = { id: '1', name: 'Test Route' };
      mockMediaRouterService.getRoute.mockResolvedValue(route);

      const result = await service.getRoute('1');
      expect(result).toEqual(route);
      expect(mockMediaRouterService.getRoute).toHaveBeenCalledWith('1');
    });

    it('should return null if route not found', async () => {
      mockMediaRouterService.getRoute.mockResolvedValue(null);

      const result = await service.getRoute('2');
      expect(result).toBeNull();
    });
  });

  describe('getStream', () => {
    it('should return a stream if found', async () => {
      const stream = { id: '1', name: 'Test Stream' };
      mockStreamService.getStream.mockResolvedValue(stream);

      const result = await service.getStream('1');
      expect(result).toEqual(stream);
      expect(mockStreamService.getStream).toHaveBeenCalledWith('1');
    });

    it('should return null if stream not found', async () => {
      mockStreamService.getStream.mockResolvedValue(null);

      const result = await service.getStream('2');
      expect(result).toBeNull();
    });
  });

  describe('updateRoute', () => {
    it('should update a route', async () => {
      const routeId = '1';
      const updateData = { name: 'Updated Route' };
      const updatedRoute = { id: routeId, name: 'Updated Route' };
      mockMediaRouterService.updateRoute.mockResolvedValue(updatedRoute);

      const result = await service.updateRoute(routeId, updateData);
      expect(result).toEqual(updatedRoute);
      expect(mockMediaRouterService.updateRoute).toHaveBeenCalledWith(routeId, updateData);
    });

    it('should return null if route not found for update', async () => {
      mockMediaRouterService.updateRoute.mockResolvedValue(null);

      const result = await service.updateRoute('2', { name: 'Updated Route' });
      expect(result).toBeNull();
    });
  });

  describe('updateStream', () => {
    it('should update a stream', async () => {
      const streamId = '1';
      const updateData = { name: 'Updated Stream' };
      const updatedStream = { id: streamId, name: 'Updated Stream' };
      mockStreamService.updateStream.mockResolvedValue(updatedStream);

      const result = await service.updateStream(streamId, updateData);
      expect(result).toEqual(updatedStream);
      expect(mockStreamService.updateStream).toHaveBeenCalledWith(streamId, updateData);
    });

    it('should return null if stream not found for update', async () => {
      mockStreamService.updateStream.mockResolvedValue(null);

      const result = await service.updateStream('2', { name: 'Updated Stream' });
      expect(result).toBeNull();
    });
  });

  describe('deleteRoute', () => {
    it('should delete a route', async () => {
      mockMediaRouterService.deleteRoute.mockResolvedValue(undefined);

      await service.deleteRoute('1');
      expect(mockMediaRouterService.deleteRoute).toHaveBeenCalledWith('1');
    });
  });

  describe('deleteStream', () => {
    it('should delete a stream', async () => {
      mockStreamService.deleteStream.mockResolvedValue(undefined);

      await service.deleteStream('1');
      expect(mockStreamService.deleteStream).toHaveBeenCalledWith('1');
    });
  });

  describe('Error Handling', () => {
    it('should handle saga execution errors gracefully', async () => {
      mockSagaOrchestrator.executeSaga.mockRejectedValue(new Error('Saga execution failed'));

      await expect(service.createRouteWithStream({}, {})).rejects.toThrow('Saga execution failed');
    });

    it('should handle route creation errors gracefully', async () => {
      mockMediaRouterService.createRoute.mockRejectedValue(new Error('Route creation failed'));

      await expect(service.createRoute({})).rejects.toThrow('Route creation failed');
    });

    it('should handle stream creation errors gracefully', async () => {
      mockStreamService.createStream.mockRejectedValue(new Error('Stream creation failed'));

      await expect(service.createStream({})).rejects.toThrow('Stream creation failed');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent saga operations', async () => {
      const sagaResult = { route: { id: '1' }, stream: { id: '1' } };
      mockSagaOrchestrator.executeSaga.mockResolvedValue(sagaResult);

      const operations = [
        service.createRouteWithStream({}, {}),
        service.createRouteWithStream({}, {}),
        service.createRouteWithStream({}, {}),
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(sagaResult);
      });
    });

    it('should handle large route and stream operations efficiently', async () => {
      const routeData = { name: 'Test Route', sourceCameraId: 'cam1', type: 'LIVE', status: 'ACTIVE' };
      const streamData = { name: 'Test Stream', type: 'RTMP', status: 'CREATED' };
      const createdRoute = { id: '1', ...routeData };
      const createdStream = { id: '1', ...streamData, routeId: '1' };

      mockMediaRouterService.createRoute.mockResolvedValue(createdRoute);
      mockStreamService.createStream.mockResolvedValue(createdStream);

      const start = Date.now();
      const routeResult = await service.createRoute(routeData);
      const streamResult = await service.createStream(streamData);
      const duration = Date.now() - start;

      expect(routeResult).toEqual(createdRoute);
      expect(streamResult).toEqual(createdStream);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});