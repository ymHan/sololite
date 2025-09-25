import { Test, TestingModule } from '@nestjs/testing';
import { MediaRouterProxyController } from '../controllers/media-router-proxy.controller';
import { GatewayService } from '../services/gateway.service';

describe('MediaRouterProxyController', () => {
  let controller: MediaRouterProxyController;
  let gatewayService: GatewayService;

  const mockGatewayService = {
    proxyRequest: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaRouterProxyController],
      providers: [
        {
          provide: GatewayService,
          useValue: mockGatewayService,
        },
      ],
    }).compile();

    controller = module.get<MediaRouterProxyController>(MediaRouterProxyController);
    gatewayService = module.get<GatewayService>(GatewayService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createRoute', () => {
    it('should proxy route creation request', async () => {
      const createRouteDto = {
        name: 'Test Route',
        sourceCameraId: 'camera123',
        destinationUrl: 'rtmp://example.com/stream',
        type: 'LIVE',
      };

      const expectedResponse = { id: 'route123', ...createRouteDto };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.createRoute(createRouteDto, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('POST', '/media-router/route', createRouteDto);
    });
  });

  describe('getRoute', () => {
    it('should proxy route retrieval request', async () => {
      const routeId = 'route123';
      const expectedResponse = { id: routeId, name: 'Test Route' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getRoute(routeId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', `/media-router/route/${routeId}`, '');
    });
  });

  describe('listRoutes', () => {
    it('should proxy route list request', async () => {
      const expectedResponse = { routes: [], total: 0 };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.listRoutes(1, 10, 'ACTIVE');

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('media-router', '/media-router/routes', 'GET', undefined, expect.any(Object));
    });
  });

  describe('updateRoute', () => {
    it('should proxy route update request', async () => {
      const routeId = 'route123';
      const updateRouteDto = { name: 'Updated Route' };
      const expectedResponse = { id: routeId, ...updateRouteDto };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.updateRoute(routeId, updateRouteDto, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('PUT', `/media-router/route/${routeId}`, updateRouteDto);
    });
  });

  describe('deleteRoute', () => {
    it('should proxy route deletion request', async () => {
      const routeId = 'route123';
      const expectedResponse = { message: 'Route deleted successfully' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.deleteRoute(routeId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('DELETE', `/media-router/route/${routeId}`, '');
    });
  });

  describe('createStream', () => {
    it('should proxy stream creation request', async () => {
      const createStreamDto = {
        name: 'Test Stream',
        routeId: 'route123',
        type: 'RTMP',
        url: 'rtmp://example.com/stream',
      };

      const expectedResponse = { id: 'stream123', ...createStreamDto };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.createStream(createStreamDto, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('POST', '/media-router/stream', createStreamDto);
    });
  });

  describe('getStream', () => {
    it('should proxy stream retrieval request', async () => {
      const streamId = 'stream123';
      const expectedResponse = { id: streamId, name: 'Test Stream' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.getStream(streamId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('GET', `/media-router/stream/${streamId}`, '');
    });
  });

  describe('listStreams', () => {
    it('should proxy stream list request', async () => {
      const expectedResponse = { streams: [], total: 0 };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.listStreams('route123', 1, 10);

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('media-router', '/media-router/streams', 'GET', undefined, expect.any(Object));
    });
  });

  describe('startStream', () => {
    it('should proxy stream start request', async () => {
      const streamId = 'stream123';
      const expectedResponse = { message: 'Stream started successfully' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.startStream(streamId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('POST', `/media-router/stream/${streamId}/start`, '');
    });
  });

  describe('stopStream', () => {
    it('should proxy stream stop request', async () => {
      const streamId = 'stream123';
      const expectedResponse = { message: 'Stream stopped successfully' };

      mockGatewayService.proxyRequest.mockResolvedValue(expectedResponse);

      const result = await controller.stopStream(streamId, {});

      expect(result).toEqual(expectedResponse);
      expect(mockGatewayService.proxyRequest).toHaveBeenCalledWith('POST', `/media-router/stream/${streamId}/stop`, '');
    });
  });
});
