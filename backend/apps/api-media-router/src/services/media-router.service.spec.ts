import { Test, TestingModule } from '@nestjs/testing';
import { MediaRouterService } from './media-router.service';
import { NodeSelectionService } from './node-selection.service';
import { UrlGenerationService } from './url-generation.service';
import { CacheService } from './cache.service';
import { RateLimitService } from './rate-limit.service';
import { SignatureService } from './signature.service';
import { Protocol, StreamType } from '../dto/media-router.dto';

describe('MediaRouterService', () => {
  let service: MediaRouterService;
  let nodeSelectionService: jest.Mocked<NodeSelectionService>;
  let urlGenerationService: jest.Mocked<UrlGenerationService>;
  let cacheService: jest.Mocked<CacheService>;
  let rateLimitService: jest.Mocked<RateLimitService>;
  let signatureService: jest.Mocked<SignatureService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaRouterService,
        {
          provide: NodeSelectionService,
          useValue: {
            selectBestNode: jest.fn(),
          },
        },
        {
          provide: UrlGenerationService,
          useValue: {
            generateUrl: jest.fn(),
            addSignatureToUrl: jest.fn(),
            addExpirationToUrl: jest.fn(),
          },
        },
        {
          provide: CacheService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
          },
        },
        {
          provide: RateLimitService,
          useValue: {
            checkRateLimit: jest.fn(),
          },
        },
        {
          provide: SignatureService,
          useValue: {
            generateSignature: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<MediaRouterService>(MediaRouterService);
    nodeSelectionService = module.get(NodeSelectionService);
    urlGenerationService = module.get(UrlGenerationService);
    cacheService = module.get(CacheService);
    rateLimitService = module.get(RateLimitService);
    signatureService = module.get(SignatureService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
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

      const mockNode = {
        node_id: 'node-1',
        ingest_domain: 'ingest.example.com',
        playback_domain: 'playback.example.com',
        router_score: 85,
        live_streams: 10,
        egress_mbps: 100,
        collected_at_iso: new Date().toISOString(),
      };

    const mockUrl = 'rtmp://ingest.example.com/live/test-stream';
    const mockSignature = 'test-signature';
    const mockSignedUrl = 'rtmp://ingest.example.com/live/test-stream?signature=test-signature';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return cached result when available', async () => {
      const cachedResult = {
        url: mockSignedUrl,
        node_id: 'node-1',
        node_name: 'ingest.example.com',
        router_score: 85,
        cache_ttl: 300,
        signature: mockSignature,
        expires_at: new Date().toISOString(),
      };

      cacheService.get.mockResolvedValue(cachedResult);

      const result = await service.getStreamUrl(mockDto);

      expect(result).toEqual(cachedResult);
      expect(cacheService.get).toHaveBeenCalledWith(
        'media_router:stream_url:test-partner:live:test-stream:rtmp:live'
      );
      expect(rateLimitService.checkRateLimit).not.toHaveBeenCalled();
    });

    it('should generate new URL when cache miss', async () => {
      const expectedResult = {
        url: mockSignedUrl,
        node_id: 'node-1',
        node_name: 'ingest.example.com',
        router_score: 85,
        cache_ttl: 300,
        signature: mockSignature,
        expires_at: expect.any(String),
      };

      cacheService.get.mockResolvedValue(undefined);
      rateLimitService.checkRateLimit.mockResolvedValue(undefined);
      nodeSelectionService.selectBestNode.mockResolvedValue(mockNode);
      urlGenerationService.generateUrl.mockReturnValue(mockUrl);
      signatureService.generateSignature.mockResolvedValue(mockSignature);
      urlGenerationService.addSignatureToUrl.mockReturnValue(mockSignedUrl);
      urlGenerationService.addExpirationToUrl.mockReturnValue(mockSignedUrl);

      const result = await service.getStreamUrl(mockDto);

      expect(result).toEqual(expectedResult);
      expect(rateLimitService.checkRateLimit).toHaveBeenCalledWith('test-partner', 'stream_url');
      expect(nodeSelectionService.selectBestNode).toHaveBeenCalledWith({
        partnerId: 'test-partner',
        app: 'live',
        protocol: Protocol.RTMP,
        maxAgeSec: 30,
      });
      expect(cacheService.set).toHaveBeenCalledWith(
        'media_router:stream_url:test-partner:live:test-stream:rtmp:live',
        expectedResult,
        300
      );
    });

    it('should handle errors gracefully', async () => {
      const error = new Error('Test error');
      cacheService.get.mockRejectedValue(error);

      await expect(service.getStreamUrl(mockDto)).rejects.toThrow('Test error');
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

      const mockNode = {
        node_id: 'node-1',
        ingest_domain: 'ingest.example.com',
        playback_domain: 'playback.example.com',
        router_score: 85,
        live_streams: 10,
        egress_mbps: 100,
        collected_at_iso: new Date().toISOString(),
      };

    const mockUrl = 'rtmp://ingest.example.com/live/test-stream';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return cached result when available', async () => {
      const cachedResult = {
        ingest_url: mockUrl,
        node_id: 'node-1',
        node_name: 'ingest.example.com',
        router_score: 85,
        cache_ttl: 600,
        expires_at: new Date().toISOString(),
      };

      cacheService.get.mockResolvedValue(cachedResult);

      const result = await service.getIngestUrl(mockDto);

      expect(result).toEqual(cachedResult);
      expect(cacheService.get).toHaveBeenCalledWith(
        'media_router:ingest_url:test-partner:live:test-stream:rtmp:live'
      );
    });

    it('should generate new URL when cache miss', async () => {
      const expectedResult = {
        ingest_url: mockUrl,
        node_id: 'node-1',
        node_name: 'ingest.example.com',
        router_score: 85,
        cache_ttl: 600,
        expires_at: expect.any(String),
      };

      cacheService.get.mockResolvedValue(undefined);
      rateLimitService.checkRateLimit.mockResolvedValue(undefined);
      nodeSelectionService.selectBestNode.mockResolvedValue(mockNode);
      urlGenerationService.generateIngestUrl.mockReturnValue(mockUrl);

      const result = await service.getIngestUrl(mockDto);

      expect(result).toEqual(expectedResult);
      expect(rateLimitService.checkRateLimit).toHaveBeenCalledWith('test-partner', 'ingest_url');
      expect(nodeSelectionService.selectBestNode).toHaveBeenCalledWith({
        partnerId: 'test-partner',
        app: 'live',
        protocol: Protocol.RTMP,
        maxAgeSec: 30,
      });
      expect(cacheService.set).toHaveBeenCalledWith(
        'media_router:ingest_url:test-partner:live:test-stream:rtmp:live',
        expectedResult,
        600
      );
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

      const mockNode = {
        node_id: 'node-1',
        ingest_domain: 'ingest.example.com',
        playback_domain: 'playback.example.com',
        router_score: 85,
        live_streams: 10,
        egress_mbps: 100,
        collected_at_iso: new Date().toISOString(),
      };

    const mockUrl = 'https://playback.example.com/live/test-stream/index.m3u8';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return cached result when available', async () => {
      const cachedResult = {
        playback_url: mockUrl,
        node_id: 'node-1',
        node_name: 'playback.example.com',
        router_score: 85,
        cache_ttl: 60,
        expires_at: new Date().toISOString(),
      };

      cacheService.get.mockResolvedValue(cachedResult);

      const result = await service.getPlaybackUrl(mockDto);

      expect(result).toEqual(cachedResult);
      expect(cacheService.get).toHaveBeenCalledWith(
        'media_router:playback_url:test-partner:live:test-stream:hls:live'
      );
    });

    it('should generate new URL when cache miss', async () => {
      const expectedResult = {
        playback_url: mockUrl,
        node_id: 'node-1',
        node_name: 'playback.example.com',
        router_score: 85,
        cache_ttl: 60,
        expires_at: expect.any(String),
      };

      cacheService.get.mockResolvedValue(undefined);
      rateLimitService.checkRateLimit.mockResolvedValue(undefined);
      nodeSelectionService.selectBestNode.mockResolvedValue(mockNode);
      urlGenerationService.generatePlaybackUrl.mockReturnValue(mockUrl);

      const result = await service.getPlaybackUrl(mockDto);

      expect(result).toEqual(expectedResult);
      expect(rateLimitService.checkRateLimit).toHaveBeenCalledWith('test-partner', 'playback_url');
      expect(nodeSelectionService.selectBestNode).toHaveBeenCalledWith({
        partnerId: 'test-partner',
        app: 'live',
        protocol: Protocol.HLS,
        maxAgeSec: 30,
      });
      expect(cacheService.set).toHaveBeenCalledWith(
        'media_router:playback_url:test-partner:live:test-stream:hls:live',
        expectedResult,
        60
      );
    });
  });
});
