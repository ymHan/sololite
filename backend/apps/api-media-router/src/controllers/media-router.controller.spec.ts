import { Test, TestingModule } from '@nestjs/testing';
import { MediaRouterController } from './media-router.controller';
import { MediaRouterService } from '../services/media-router.service';
import { Protocol, StreamType } from '../dto/media-router.dto';
import { RateLimitInterceptor } from '../interceptors/rate-limit.interceptor';
import { RateLimitService } from '../services/rate-limit.service';

describe('MediaRouterController', () => {
  let controller: MediaRouterController;
  let mediaRouterService: jest.Mocked<MediaRouterService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaRouterController],
      providers: [
        {
          provide: MediaRouterService,
          useValue: {
            getStreamUrl: jest.fn(),
            getIngestUrl: jest.fn(),
            getPlaybackUrl: jest.fn(),
          },
        },
        {
          provide: RateLimitService,
          useValue: {
            checkRateLimit: jest.fn(),
          },
        },
        {
          provide: RateLimitInterceptor,
          useValue: {
            intercept: jest.fn().mockImplementation((context, next) => next.handle()),
          },
        },
      ],
    }).compile();

    controller = module.get<MediaRouterController>(MediaRouterController);
    mediaRouterService = module.get(MediaRouterService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getStreamUrl', () => {
    const mockDto = {
      partner_id: 'test-partner',
      app: 'live',
      stream_key: 'test-stream',
      protocol: Protocol.RTMP,
      stream_type: StreamType.LIVE,
      max_age_sec: 30,
      use_cache: true,
    };

    const mockResponse = {
      url: 'rtmp://example.com/live/test-stream',
      node_id: 'node-1',
      node_name: 'example.com',
      router_score: 85,
      cache_ttl: 300,
      signature: 'test-signature',
      expires_at: new Date().toISOString(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return stream URL', async () => {
      mediaRouterService.getStreamUrl.mockResolvedValue(mockResponse);

      const result = await controller.getStreamUrl(mockDto);

      expect(result).toEqual(mockResponse);
      expect(mediaRouterService.getStreamUrl).toHaveBeenCalledWith(mockDto);
    });

    it('should handle service errors', async () => {
      const error = new Error('Service error');
      mediaRouterService.getStreamUrl.mockRejectedValue(error);

      await expect(controller.getStreamUrl(mockDto)).rejects.toThrow('Service error');
    });
  });

  describe('getIngestUrl', () => {
    const mockDto = {
      partner_id: 'test-partner',
      app: 'live',
      stream_key: 'test-stream',
      protocol: Protocol.RTMP,
      max_age_sec: 30,
    };

    const mockResponse = {
      ingest_url: 'rtmp://example.com/live/test-stream',
      node_id: 'node-1',
      node_name: 'example.com',
      router_score: 85,
      cache_ttl: 600,
      expires_at: new Date().toISOString(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return ingest URL', async () => {
      mediaRouterService.getIngestUrl.mockResolvedValue(mockResponse);

      const result = await controller.getIngestUrl(mockDto);

      expect(result).toEqual(mockResponse);
      expect(mediaRouterService.getIngestUrl).toHaveBeenCalledWith(mockDto);
    });

    it('should handle service errors', async () => {
      const error = new Error('Service error');
      mediaRouterService.getIngestUrl.mockRejectedValue(error);

      await expect(controller.getIngestUrl(mockDto)).rejects.toThrow('Service error');
    });
  });

  describe('getPlaybackUrl', () => {
    const mockDto = {
      partner_id: 'test-partner',
      app: 'live',
      stream_key: 'test-stream',
      protocol: Protocol.HLS,
      max_age_sec: 30,
    };

    const mockResponse = {
      playback_url: 'https://example.com/live/test-stream/index.m3u8',
      node_id: 'node-1',
      node_name: 'example.com',
      router_score: 85,
      cache_ttl: 60,
      expires_at: new Date().toISOString(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return playback URL', async () => {
      mediaRouterService.getPlaybackUrl.mockResolvedValue(mockResponse);

      const result = await controller.getPlaybackUrl(mockDto);

      expect(result).toEqual(mockResponse);
      expect(mediaRouterService.getPlaybackUrl).toHaveBeenCalledWith(mockDto);
    });

    it('should handle service errors', async () => {
      const error = new Error('Service error');
      mediaRouterService.getPlaybackUrl.mockRejectedValue(error);

      await expect(controller.getPlaybackUrl(mockDto)).rejects.toThrow('Service error');
    });
  });

  describe('getRtmpIngestUrl', () => {
    const partnerId = 'test-partner';
    const app = 'live';
    const streamKey = 'test-stream';
    const maxAgeSec = 30;

    const mockResponse = {
      ingest_url: 'rtmp://example.com/live/test-stream',
      node_id: 'node-1',
      node_name: 'example.com',
      router_score: 85,
      cache_ttl: 600,
      expires_at: new Date().toISOString(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return RTMP ingest URL', async () => {
      mediaRouterService.getIngestUrl.mockResolvedValue(mockResponse);

      const result = await controller.getRtmpIngest(partnerId, app, streamKey, maxAgeSec);

      expect(result).toEqual(mockResponse);
      expect(mediaRouterService.getIngestUrl).toHaveBeenCalledWith({
        partner_id: partnerId,
        app,
        stream_key: streamKey,
        protocol: Protocol.RTMP,
        max_age_sec: maxAgeSec,
      });
    });

    it('should handle service errors', async () => {
      const error = new Error('Service error');
      mediaRouterService.getIngestUrl.mockRejectedValue(error);

      await expect(controller.getRtmpIngest(partnerId, app, streamKey, maxAgeSec)).rejects.toThrow('Service error');
    });
  });

  describe('getHlsPlaybackUrl', () => {
    const partnerId = 'test-partner';
    const app = 'live';
    const streamKey = 'test-stream';
    const maxAgeSec = 30;

    const mockResponse = {
      playback_url: 'https://example.com/live/test-stream/index.m3u8',
      node_id: 'node-1',
      node_name: 'example.com',
      router_score: 85,
      cache_ttl: 60,
      expires_at: new Date().toISOString(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return HLS playback URL', async () => {
      mediaRouterService.getPlaybackUrl.mockResolvedValue(mockResponse);

      const result = await controller.getHlsPlayback(partnerId, app, streamKey, maxAgeSec);

      expect(result).toEqual(mockResponse);
      expect(mediaRouterService.getPlaybackUrl).toHaveBeenCalledWith({
        partner_id: partnerId,
        app,
        stream_key: streamKey,
        protocol: Protocol.HLS,
        max_age_sec: maxAgeSec,
      });
    });

    it('should handle service errors', async () => {
      const error = new Error('Service error');
      mediaRouterService.getPlaybackUrl.mockRejectedValue(error);

      await expect(controller.getHlsPlayback(partnerId, app, streamKey, maxAgeSec)).rejects.toThrow('Service error');
    });
  });

  describe('getHealth', () => {
    it('should return health status', () => {
      const result = controller.getHealth();

      expect(result).toEqual({
        status: 'ok',
        timestamp: expect.any(String),
      });
    });
  });
});
