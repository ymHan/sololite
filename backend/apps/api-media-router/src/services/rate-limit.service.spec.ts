import { Test, TestingModule } from '@nestjs/testing';
import { InjectQueue } from '@nestjs/bullmq';
import { RateLimitService } from './rate-limit.service';
import { Queue } from 'bullmq';

describe('RateLimitService', () => {
  let service: RateLimitService;
  let rateLimitQueue: jest.Mocked<Queue>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RateLimitService,
        {
          provide: 'BullQueue_rate-limit',
          useValue: {
            add: jest.fn(),
            getJobs: jest.fn(),
            clean: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<RateLimitService>(RateLimitService);
    rateLimitQueue = module.get('BullQueue_rate-limit');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('checkRateLimit', () => {
    const partnerId = 'test-partner';
    const action = 'stream_url';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should allow request when under rate limit', async () => {
      const mockJobs = [
        { data: { timestamp: Date.now() - 1000 }, id: '1', name: 'test', queue: 'test' } as any, // 1 second ago
        { data: { timestamp: Date.now() - 2000 }, id: '2', name: 'test', queue: 'test' } as any, // 2 seconds ago
      ];
      rateLimitQueue.getJobs.mockResolvedValue(mockJobs);

      await expect(service.checkRateLimit(partnerId, action)).resolves.not.toThrow();
      expect(rateLimitQueue.add).toHaveBeenCalledWith('record-request', {
        partnerId,
        action,
        timestamp: expect.any(Number),
      });
    });

    it('should throw error when rate limit exceeded', async () => {
      const mockJobs = Array(101).fill(null).map((_, i) => ({
        data: { timestamp: Date.now() - i * 1000 },
        id: `job-${i}`,
        name: 'test',
        queue: 'test',
      } as any));
      rateLimitQueue.getJobs.mockResolvedValue(mockJobs);

      await expect(service.checkRateLimit(partnerId, action)).rejects.toThrow('Rate limit exceeded');
    });

    it('should handle queue errors gracefully', async () => {
      const error = new Error('Queue error');
      rateLimitQueue.getJobs.mockRejectedValue(error);

      await expect(service.checkRateLimit(partnerId, action)).rejects.toThrow('Queue error');
    });
  });

  describe('resetRateLimit', () => {
    const partnerId = 'test-partner';
    const action = 'stream_url';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should reset rate limit for specific action', async () => {
      rateLimitQueue.clean.mockResolvedValue(undefined);

      await service.resetRateLimit(partnerId, action);

      expect(rateLimitQueue.clean).toHaveBeenCalledWith(0, 100, `rate_limit:${partnerId}:${action}`);
    });

    it('should reset rate limit for all actions when no action specified', async () => {
      rateLimitQueue.clean.mockResolvedValue(undefined);

      await service.resetRateLimit(partnerId);

      expect(rateLimitQueue.clean).toHaveBeenCalledTimes(3); // 3 actions: stream_url, ingest_url, playback_url
    });

    it('should handle queue errors gracefully', async () => {
      const error = new Error('Queue error');
      rateLimitQueue.clean.mockRejectedValue(error);

      await expect(service.resetRateLimit(partnerId, action)).rejects.toThrow('Queue error');
    });
  });

  describe('getRateLimitStatus', () => {
    const partnerId = 'test-partner';
    const action = 'stream_url';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should return rate limit status', async () => {
      const mockJobs = [
        { data: { timestamp: Date.now() - 1000 }, id: '1', name: 'test', queue: 'test' } as any,
        { data: { timestamp: Date.now() - 2000 }, id: '2', name: 'test', queue: 'test' } as any,
      ];
      rateLimitQueue.getJobs.mockResolvedValue(mockJobs);

      const result = await service.getRateLimitStatus(partnerId, action);

      expect(result).toEqual({
        partnerId,
        action,
        currentRequests: 2,
        limit: 100,
        windowMs: 60000,
        remainingRequests: 98,
        resetTime: expect.any(Date),
      });
    });

    it('should handle queue errors gracefully', async () => {
      const error = new Error('Queue error');
      rateLimitQueue.getJobs.mockRejectedValue(error);

      await expect(service.getRateLimitStatus(partnerId, action)).rejects.toThrow('Queue error');
    });
  });
});
