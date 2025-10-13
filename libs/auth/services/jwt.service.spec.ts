import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '../services/jwt.service';
import { ConfigService } from '@nestjs/config';

describe('JwtService', () => {
  let service: JwtService;
  let configService: ConfigService;

  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string) => {
      const config: Record<string, string> = {
        'JWT_SECRET': 'test-secret',
        'JWT_EXPIRES_IN': '1h',
        'JWT_REFRESH_SECRET': 'test-refresh-secret',
        'JWT_REFRESH_EXPIRES_IN': '7d',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('sign', () => {
    it('should sign payload and return token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };

      const result = await service.sign(payload);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('expiresIn');
      expect(result.token).toBeDefined();
      expect(result.expiresIn).toBe('1h');
    });

    it('should sign payload with custom options', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const options = { expiresIn: '2h' };

      const result = await service.sign(payload, options);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('expiresIn');
      expect(result.expiresIn).toBe('2h');
    });

    it('should handle empty payload', async () => {
      const payload = {};

      const result = await service.sign(payload);

      expect(result).toHaveProperty('token');
      expect(result.token).toBeDefined();
    });

    it('should handle null payload', async () => {
      const payload = null;

      await expect(service.sign(payload)).rejects.toThrow();
    });
  });

  describe('verify', () => {
    it('should verify valid token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload);

      const result = await service.verify(token);

      expect(result).toHaveProperty('userId');
      expect(result).toHaveProperty('email');
      expect(result.userId).toBe('user123');
      expect(result.email).toBe('test@example.com');
    });

    it('should throw error for invalid token', async () => {
      const invalidToken = 'invalid-token';

      await expect(service.verify(invalidToken)).rejects.toThrow();
    });

    it('should throw error for expired token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload, { expiresIn: '1ms' });

      // Wait for token to expire
      await new Promise(resolve => setTimeout(resolve, 10));

      await expect(service.verify(token)).rejects.toThrow();
    });

    it('should throw error for malformed token', async () => {
      const malformedToken = 'malformed.token';

      await expect(service.verify(malformedToken)).rejects.toThrow();
    });
  });

  describe('signRefreshToken', () => {
    it('should sign refresh token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };

      const result = await service.signRefreshToken(payload);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('expiresIn');
      expect(result.token).toBeDefined();
      expect(result.expiresIn).toBe('7d');
    });

    it('should sign refresh token with custom options', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const options = { expiresIn: '14d' };

      const result = await service.signRefreshToken(payload, options);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('expiresIn');
      expect(result.expiresIn).toBe('14d');
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify valid refresh token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.signRefreshToken(payload);

      const result = await service.verifyRefreshToken(token);

      expect(result).toHaveProperty('userId');
      expect(result).toHaveProperty('email');
      expect(result.userId).toBe('user123');
      expect(result.email).toBe('test@example.com');
    });

    it('should throw error for invalid refresh token', async () => {
      const invalidToken = 'invalid-refresh-token';

      await expect(service.verifyRefreshToken(invalidToken)).rejects.toThrow();
    });

    it('should throw error for expired refresh token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.signRefreshToken(payload, { expiresIn: '1ms' });

      // Wait for token to expire
      await new Promise(resolve => setTimeout(resolve, 10));

      await expect(service.verifyRefreshToken(token)).rejects.toThrow();
    });
  });

  describe('decode', () => {
    it('should decode token without verification', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload);

      const result = await service.decode(token);

      expect(result).toHaveProperty('userId');
      expect(result).toHaveProperty('email');
      expect(result.userId).toBe('user123');
      expect(result.email).toBe('test@example.com');
    });

    it('should decode expired token without verification', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload, { expiresIn: '1ms' });

      // Wait for token to expire
      await new Promise(resolve => setTimeout(resolve, 10));

      const result = await service.decode(token);

      expect(result).toHaveProperty('userId');
      expect(result).toHaveProperty('email');
      expect(result.userId).toBe('user123');
      expect(result.email).toBe('test@example.com');
    });

    it('should return null for invalid token', async () => {
      const invalidToken = 'invalid-token';

      const result = await service.decode(invalidToken);

      expect(result).toBeNull();
    });
  });

  describe('getTokenExpiration', () => {
    it('should get token expiration time', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload);

      const result = await service.getTokenExpiration(token);

      expect(result).toBeInstanceOf(Date);
      expect(result.getTime()).toBeGreaterThan(Date.now());
    });

    it('should return null for invalid token', async () => {
      const invalidToken = 'invalid-token';

      const result = await service.getTokenExpiration(invalidToken);

      expect(result).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('should return false for valid token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload);

      const result = await service.isTokenExpired(token);

      expect(result).toBe(false);
    });

    it('should return true for expired token', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload, { expiresIn: '1ms' });

      // Wait for token to expire
      await new Promise(resolve => setTimeout(resolve, 10));

      const result = await service.isTokenExpired(token);

      expect(result).toBe(true);
    });

    it('should return true for invalid token', async () => {
      const invalidToken = 'invalid-token';

      const result = await service.isTokenExpired(invalidToken);

      expect(result).toBe(true);
    });
  });

  describe('refreshToken', () => {
    it('should refresh token with new expiration', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload);

      const result = await service.refreshToken(token);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('expiresIn');
      expect(result.token).toBeDefined();
      expect(result.expiresIn).toBe('1h');
    });

    it('should refresh token with custom expiration', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };
      const { token } = await service.sign(payload);

      const result = await service.refreshToken(token, { expiresIn: '2h' });

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('expiresIn');
      expect(result.expiresIn).toBe('2h');
    });

    it('should throw error for invalid token', async () => {
      const invalidToken = 'invalid-token';

      await expect(service.refreshToken(invalidToken)).rejects.toThrow();
    });
  });

  describe('Error Handling', () => {
    it('should handle missing JWT secret', async () => {
      mockConfigService.get.mockReturnValue(undefined);

      const payload = { userId: 'user123' };

      await expect(service.sign(payload)).rejects.toThrow();
    });

    it('should handle invalid JWT secret', async () => {
      mockConfigService.get.mockReturnValue('');

      const payload = { userId: 'user123' };

      await expect(service.sign(payload)).rejects.toThrow();
    });

    it('should handle token verification errors gracefully', async () => {
      const invalidToken = 'invalid-token';

      await expect(service.verify(invalidToken)).rejects.toThrow();
    });
  });

  describe('Performance', () => {
    it('should handle concurrent token operations', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };

      const operations = [
        service.sign(payload),
        service.sign(payload),
        service.sign(payload),
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toHaveProperty('token');
        expect(result).toHaveProperty('expiresIn');
      });
    });

    it('should handle high volume token generation', async () => {
      const payload = { userId: 'user123', email: 'test@example.com' };

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await service.sign(payload);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
