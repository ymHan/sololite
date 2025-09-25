import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from '../services/redis.service';

describe('RedisService', () => {
  let service: RedisService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RedisService],
    }).compile();

    service = module.get<RedisService>(RedisService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('set', () => {
    it('should set a key-value pair', async () => {
      const key = 'test-key';
      const value = 'test-value';
      const ttl = 3600;

      const result = await service.set(key, value, ttl);

      expect(result).toBe('OK');
    });

    it('should set a key-value pair without TTL', async () => {
      const key = 'test-key';
      const value = 'test-value';

      const result = await service.set(key, value);

      expect(result).toBe('OK');
    });

    it('should handle invalid key', async () => {
      const key = '';
      const value = 'test-value';

      await expect(service.set(key, value)).rejects.toThrow();
    });
  });

  describe('get', () => {
    it('should get a value by key', async () => {
      const key = 'test-key';
      const value = 'test-value';

      // First set a value
      await service.set(key, value);
      
      const result = await service.get(key);

      expect(result).toBe(value);
    });

    it('should return null for non-existent key', async () => {
      const key = 'non-existent-key';
      
      const result = await service.get(key);

      expect(result).toBeNull();
    });

    it('should handle invalid key', async () => {
      const key = '';

      await expect(service.get(key)).rejects.toThrow();
    });
  });

  describe('del', () => {
    it('should delete a key', async () => {
      const key = 'test-key';
      const value = 'test-value';

      // First set a value
      await service.set(key, value);
      
      const result = await service.del(key);

      expect(result).toBe(1);
    });

    it('should return 0 for non-existent key', async () => {
      const key = 'non-existent-key';
      
      const result = await service.del(key);

      expect(result).toBe(0);
    });

    it('should handle invalid key', async () => {
      const key = '';

      await expect(service.del(key)).rejects.toThrow();
    });
  });

  describe('exists', () => {
    it('should check if key exists', async () => {
      const key = 'test-key';
      const value = 'test-value';

      // First set a value
      await service.set(key, value);
      
      const result = await service.exists(key);

      expect(result).toBe(1);
    });

    it('should return 0 for non-existent key', async () => {
      const key = 'non-existent-key';
      
      const result = await service.exists(key);

      expect(result).toBe(0);
    });

    it('should handle invalid key', async () => {
      const key = '';

      await expect(service.exists(key)).rejects.toThrow();
    });
  });

  describe('expire', () => {
    it('should set expiration for key', async () => {
      const key = 'test-key';
      const value = 'test-value';
      const ttl = 3600;

      // First set a value
      await service.set(key, value);
      
      const result = await service.expire(key, ttl);

      expect(result).toBe(1);
    });

    it('should return 0 for non-existent key', async () => {
      const key = 'non-existent-key';
      const ttl = 3600;
      
      const result = await service.expire(key, ttl);

      expect(result).toBe(0);
    });

    it('should handle invalid key', async () => {
      const key = '';
      const ttl = 3600;

      await expect(service.expire(key, ttl)).rejects.toThrow();
    });
  });

  describe('ttl', () => {
    it('should get TTL for key', async () => {
      const key = 'test-key';
      const value = 'test-value';
      const ttl = 3600;

      // First set a value with TTL
      await service.set(key, value, ttl);
      
      const result = await service.ttl(key);

      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThanOrEqual(ttl);
    });

    it('should return -1 for key without expiration', async () => {
      const key = 'test-key';
      const value = 'test-value';

      // First set a value without TTL
      await service.set(key, value);
      
      const result = await service.ttl(key);

      expect(result).toBe(-1);
    });

    it('should return -2 for non-existent key', async () => {
      const key = 'non-existent-key';
      
      const result = await service.ttl(key);

      expect(result).toBe(-2);
    });
  });

  describe('hset', () => {
    it('should set hash field', async () => {
      const key = 'test-hash';
      const field = 'test-field';
      const value = 'test-value';

      const result = await service.hset(key, field, value);

      expect(result).toBe(1);
    });

    it('should update existing hash field', async () => {
      const key = 'test-hash';
      const field = 'test-field';
      const value1 = 'test-value-1';
      const value2 = 'test-value-2';

      // First set a field
      await service.hset(key, field, value1);
      
      const result = await service.hset(key, field, value2);

      expect(result).toBe(0);
    });

    it('should handle invalid key', async () => {
      const key = '';
      const field = 'test-field';
      const value = 'test-value';

      await expect(service.hset(key, field, value)).rejects.toThrow();
    });
  });

  describe('hget', () => {
    it('should get hash field value', async () => {
      const key = 'test-hash';
      const field = 'test-field';
      const value = 'test-value';

      // First set a field
      await service.hset(key, field, value);
      
      const result = await service.hget(key, field);

      expect(result).toBe(value);
    });

    it('should return null for non-existent field', async () => {
      const key = 'test-hash';
      const field = 'non-existent-field';
      
      const result = await service.hget(key, field);

      expect(result).toBeNull();
    });

    it('should return null for non-existent key', async () => {
      const key = 'non-existent-hash';
      const field = 'test-field';
      
      const result = await service.hget(key, field);

      expect(result).toBeNull();
    });
  });

  describe('hgetall', () => {
    it('should get all hash fields', async () => {
      const key = 'test-hash';
      const field1 = 'field1';
      const value1 = 'value1';
      const field2 = 'field2';
      const value2 = 'value2';

      // First set some fields
      await service.hset(key, field1, value1);
      await service.hset(key, field2, value2);
      
      const result = await service.hgetall(key);

      expect(result).toHaveProperty(field1, value1);
      expect(result).toHaveProperty(field2, value2);
    });

    it('should return empty object for non-existent key', async () => {
      const key = 'non-existent-hash';
      
      const result = await service.hgetall(key);

      expect(result).toEqual({});
    });
  });

  describe('hdel', () => {
    it('should delete hash field', async () => {
      const key = 'test-hash';
      const field = 'test-field';
      const value = 'test-value';

      // First set a field
      await service.hset(key, field, value);
      
      const result = await service.hdel(key, field);

      expect(result).toBe(1);
    });

    it('should return 0 for non-existent field', async () => {
      const key = 'test-hash';
      const field = 'non-existent-field';
      
      const result = await service.hdel(key, field);

      expect(result).toBe(0);
    });

    it('should return 0 for non-existent key', async () => {
      const key = 'non-existent-hash';
      const field = 'test-field';
      
      const result = await service.hdel(key, field);

      expect(result).toBe(0);
    });
  });

  describe('sadd', () => {
    it('should add member to set', async () => {
      const key = 'test-set';
      const member = 'test-member';

      const result = await service.sadd(key, member);

      expect(result).toBe(1);
    });

    it('should return 0 for existing member', async () => {
      const key = 'test-set';
      const member = 'test-member';

      // First add a member
      await service.sadd(key, member);
      
      const result = await service.sadd(key, member);

      expect(result).toBe(0);
    });

    it('should handle invalid key', async () => {
      const key = '';
      const member = 'test-member';

      await expect(service.sadd(key, member)).rejects.toThrow();
    });
  });

  describe('smembers', () => {
    it('should get all set members', async () => {
      const key = 'test-set';
      const member1 = 'member1';
      const member2 = 'member2';

      // First add some members
      await service.sadd(key, member1);
      await service.sadd(key, member2);
      
      const result = await service.smembers(key);

      expect(result).toContain(member1);
      expect(result).toContain(member2);
    });

    it('should return empty array for non-existent key', async () => {
      const key = 'non-existent-set';
      
      const result = await service.smembers(key);

      expect(result).toEqual([]);
    });
  });

  describe('srem', () => {
    it('should remove member from set', async () => {
      const key = 'test-set';
      const member = 'test-member';

      // First add a member
      await service.sadd(key, member);
      
      const result = await service.srem(key, member);

      expect(result).toBe(1);
    });

    it('should return 0 for non-existent member', async () => {
      const key = 'test-set';
      const member = 'non-existent-member';
      
      const result = await service.srem(key, member);

      expect(result).toBe(0);
    });

    it('should return 0 for non-existent key', async () => {
      const key = 'non-existent-set';
      const member = 'test-member';
      
      const result = await service.srem(key, member);

      expect(result).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle connection errors gracefully', async () => {
      // Mock connection error
      jest.spyOn(service as any, 'getClient').mockRejectedValue(new Error('Connection failed'));

      await expect(service.set('key', 'value')).rejects.toThrow('Connection failed');
    });

    it('should handle timeout errors gracefully', async () => {
      // Mock timeout error
      jest.spyOn(service as any, 'getClient').mockRejectedValue(new Error('Timeout'));

      await expect(service.get('key')).rejects.toThrow('Timeout');
    });

    it('should handle invalid data types gracefully', async () => {
      const key = 'test-key';
      const value = null;

      await expect(service.set(key, value)).rejects.toThrow();
    });
  });

  describe('Performance', () => {
    it('should handle concurrent operations', async () => {
      const operations = [
        service.set('key1', 'value1'),
        service.set('key2', 'value2'),
        service.set('key3', 'value3'),
        service.get('key1'),
        service.get('key2'),
        service.get('key3'),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(6);
      expect(results[0]).toBe('OK');
      expect(results[1]).toBe('OK');
      expect(results[2]).toBe('OK');
      expect(results[3]).toBe('value1');
      expect(results[4]).toBe('value2');
      expect(results[5]).toBe('value3');
    });

    it('should handle bulk operations efficiently', async () => {
      const start = Date.now();
      
      // Perform bulk operations
      for (let i = 0; i < 100; i++) {
        await service.set(`key${i}`, `value${i}`);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
