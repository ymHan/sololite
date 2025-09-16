import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { UrlGenerationService } from './url-generation.service';
import { Protocol, StreamType } from '../dto/media-router.dto';

describe('UrlGenerationService', () => {
  let service: UrlGenerationService;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UrlGenerationService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('example.com'),
          },
        },
      ],
    }).compile();

    service = module.get<UrlGenerationService>(UrlGenerationService);
    configService = module.get(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateUrl', () => {
    const mockRequest = {
      nodeDomain: 'node.example.com',
      app: 'live',
      streamKey: 'test-stream',
      protocol: Protocol.RTMP,
      streamType: StreamType.LIVE,
      useHttps: false,
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should generate RTMP URL for live stream', () => {
      const result = service.generateUrl(mockRequest);

      expect(result).toBe('rtmp://node.example.com/live/test-stream');
    });

    it('should generate HLS URL for VOD stream', () => {
      const request = {
        ...mockRequest,
        protocol: Protocol.HLS,
        streamType: StreamType.VOD,
        useHttps: true,
      };

      const result = service.generateUrl(request);

      expect(result).toBe('https://node.example.com/live/test-stream/index.m3u8');
    });

    it('should generate DASH URL', () => {
      const request = {
        ...mockRequest,
        protocol: Protocol.DASH,
        useHttps: true,
      };

      const result = service.generateUrl(request);

      expect(result).toBe('https://node.example.com/live/test-stream/manifest.mpd');
    });

    it('should handle different apps', () => {
      const request = {
        ...mockRequest,
        app: 'vod',
      };

      const result = service.generateUrl(request);

      expect(result).toBe('rtmp://node.example.com/vod/test-stream');
    });

    it('should handle different stream keys', () => {
      const request = {
        ...mockRequest,
        streamKey: 'another-stream',
      };

      const result = service.generateUrl(request);

      expect(result).toBe('rtmp://node.example.com/live/another-stream');
    });
  });

  describe('generateIngestUrl', () => {
    const mockRequest = {
      nodeDomain: 'ingest.example.com',
      app: 'live',
      streamKey: 'test-stream',
      protocol: Protocol.RTMP,
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should generate RTMP ingest URL', () => {
      const result = service.generateIngestUrl(mockRequest);

      expect(result).toBe('rtmp://ingest.example.com/live/test-stream');
    });

    it('should generate SRT ingest URL', () => {
      const request = {
        ...mockRequest,
        protocol: Protocol.RTMP,
      };

      const result = service.generateIngestUrl(request);

      expect(result).toBe('srt://ingest.example.com:9998/live/test-stream');
    });

    it('should handle different apps', () => {
      const request = {
        ...mockRequest,
        app: 'vod',
      };

      const result = service.generateIngestUrl(request);

      expect(result).toBe('rtmp://ingest.example.com/vod/test-stream');
    });
  });

  describe('generatePlaybackUrl', () => {
    const mockRequest = {
      nodeDomain: 'playback.example.com',
      app: 'live',
      streamKey: 'test-stream',
      protocol: Protocol.HLS,
      useHttps: true,
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should generate HLS playback URL', () => {
      const result = service.generatePlaybackUrl(mockRequest);

      expect(result).toBe('https://playback.example.com/live/test-stream/index.m3u8');
    });

    it('should generate DASH playback URL', () => {
      const request = {
        ...mockRequest,
        protocol: Protocol.DASH,
      };

      const result = service.generatePlaybackUrl(request);

      expect(result).toBe('https://playback.example.com/live/test-stream/manifest.mpd');
    });

    it('should generate RTMP playback URL', () => {
      const request = {
        ...mockRequest,
        protocol: Protocol.RTMP,
        useHttps: false,
      };

      const result = service.generatePlaybackUrl(request);

      expect(result).toBe('rtmp://playback.example.com/live/test-stream');
    });

    it('should handle HTTP instead of HTTPS', () => {
      const request = {
        ...mockRequest,
        useHttps: false,
      };

      const result = service.generatePlaybackUrl(request);

      expect(result).toBe('http://playback.example.com/live/test-stream/index.m3u8');
    });
  });

  describe('addSignatureToUrl', () => {
    const url = 'https://example.com/test';
    const signature = 'test-signature';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should add signature to URL', () => {
      const result = service.addSignatureToUrl(url, signature);

      expect(result).toBe('https://example.com/test?signature=test-signature');
    });

    it('should add signature to URL with existing query parameters', () => {
      const urlWithQuery = 'https://example.com/test?param=value';
      const result = service.addSignatureToUrl(urlWithQuery, signature);

      expect(result).toBe('https://example.com/test?param=value&signature=test-signature');
    });

    it('should handle empty signature', () => {
      const result = service.addSignatureToUrl(url, '');

      expect(result).toBe('https://example.com/test?signature=');
    });
  });

  describe('addExpirationToUrl', () => {
    const url = 'https://example.com/test';
    const expiresAt = new Date('2024-12-31T23:59:59Z');

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should add expiration to URL', () => {
      const result = service.addExpirationToUrl(url, expiresAt);

      expect(result).toBe('https://example.com/test?expires=1735689599');
    });

    it('should add expiration to URL with existing query parameters', () => {
      const urlWithQuery = 'https://example.com/test?param=value';
      const result = service.addExpirationToUrl(urlWithQuery, expiresAt);

      expect(result).toBe('https://example.com/test?param=value&expires=1735689599');
    });

    it('should handle different expiration times', () => {
      const differentExpiresAt = new Date('2024-01-01T00:00:00Z');
      const result = service.addExpirationToUrl(url, differentExpiresAt);

      expect(result).toBe('https://example.com/test?expires=1704067200');
    });
  });
});
