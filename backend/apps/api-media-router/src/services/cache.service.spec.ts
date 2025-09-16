import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { CacheService } from './cache.service';
import { Cache } from 'cache-manager';

describe('CacheService', () => {
  let service: CacheService;
  let cacheManager: jest.Mocked<Cache>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CacheService,
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CacheService>(CacheService);
    cacheManager = module.get(CACHE_MANAGER);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('get', () => {
    it('should return cached value when found', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      cacheManager.get.mockResolvedValue(value);

      const result = await service.get(key);

      expect(result).toEqual(value);
      expect(cacheManager.get).toHaveBeenCalledWith(key);
    });

    it('should return undefined when cache miss', async () => {
      const key = 'test-key';
      cacheManager.get.mockResolvedValue(undefined);

      const result = await service.get(key);

      expect(result).toBeUndefined();
      expect(cacheManager.get).toHaveBeenCalledWith(key);
    });

    it('should handle cache errors gracefully', async () => {
      const key = 'test-key';
      const error = new Error('Cache error');
      cacheManager.get.mockRejectedValue(error);

      const result = await service.get(key);

      expect(result).toBeUndefined();
    });

    it('should handle cache errors with generic type', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      cacheManager.get.mockResolvedValue(value);

      const result = await service.get<{ data: string }>(key);

      expect(result).toEqual(value);
    });
  });

  describe('set', () => {
    it('should set value in cache', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      const ttl = 300;
      cacheManager.set.mockResolvedValue(undefined);

      await service.set(key, value, ttl);

      expect(cacheManager.set).toHaveBeenCalledWith(key, value, ttl);
    });

    it('should set value without TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      cacheManager.set.mockResolvedValue(undefined);

      await service.set(key, value);

      expect(cacheManager.set).toHaveBeenCalledWith(key, value, undefined);
    });

    it('should handle cache errors gracefully', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      const error = new Error('Cache error');
      cacheManager.set.mockRejectedValue(error);

      await service.set(key, value);

      // Should not throw error
      expect(cacheManager.set).toHaveBeenCalledWith(key, value, undefined);
    });
  });

  describe('del', () => {
    it('should delete value from cache', async () => {
      const key = 'test-key';
      cacheManager.del.mockResolvedValue(undefined);

      await service.del(key);

      expect(cacheManager.del).toHaveBeenCalledWith(key);
    });

    it('should handle cache errors gracefully', async () => {
      const key = 'test-key';
      const error = new Error('Cache error');
      cacheManager.del.mockRejectedValue(error);

      await service.del(key);

      // Should not throw error
      expect(cacheManager.del).toHaveBeenCalledWith(key);
    });
  });
});
