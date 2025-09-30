import { Test, TestingModule } from '@nestjs/testing';
import { MediaRouterSagaService } from '../services/media-router-saga.service';
import { MediaRouterService } from '../services/media-router.service';
import { StreamService } from '../services/stream.service';
import { SagaOrchestrator } from '@libs/saga';

describe('MediaRouterSagaService', () => {
  let service: MediaRouterSagaService;
  let mediaRouterService: MediaRouterService;
  let streamService: StreamService;
  let sagaOrchestrator: SagaOrchestrator;

  const mockMediaRouterService = {
    createRoute: jest.fn(),
    deleteRoute: jest.fn(),
  };

  const mockStreamService = {
    createStream: jest.fn(),
    deleteStream: jest.fn(),
  };

  const mockSagaOrchestrator = {
    executeSaga: jest.fn(),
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
    it('should create route with stream using saga', async () => {
      const routeData = {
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

      const streamData = {
        name: 'Test Stream',
        cameraId: 'camera-1',
        type: 'live',
        streamUrl: 'rtmp://test.com/live',
        streamKey: 'test-key',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        autoStart: false,
        recording: false,
      };

      const mockResult = {
        success: true,
        routeId: 'route-123',
        streamId: 'stream-123',
      };

      mockSagaOrchestrator.executeSaga.mockResolvedValue(mockResult);

      const result = await service.createRouteWithStream(routeData, streamData);

      expect(result).toEqual(mockResult);
      expect(mockSagaOrchestrator.executeSaga).toHaveBeenCalled();
    });
  });

  describe('deleteRouteWithStream', () => {
    it('should delete route with stream using saga', async () => {
      const routeId = 'route-123';
      const streamId = 'stream-123';

      const mockResult = {
        success: true,
        routeId,
        streamId,
      };

      mockSagaOrchestrator.executeSaga.mockResolvedValue(mockResult);

      const result = await service.deleteRouteWithStream(routeId, streamId);

      expect(result).toEqual(mockResult);
      expect(mockSagaOrchestrator.executeSaga).toHaveBeenCalled();
    });
  });
});