import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyService } from '../services/api-key.service';

describe('ApiKeyService', () => {
  let service: ApiKeyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiKeyService],
    }).compile();

    service = module.get<ApiKeyService>(ApiKeyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateApiKey', () => {
    it('should generate a valid API key', () => {
      const result = service.generateApiKey();

      expect(result).toHaveProperty('apiKey');
      expect(result).toHaveProperty('secret');
      expect(result.apiKey).toMatch(/^sk_live_[a-zA-Z0-9]+$/);
      expect(result.secret).toMatch(/^[a-zA-Z0-9]+$/);
    });

    it('should generate unique API keys', () => {
      const key1 = service.generateApiKey();
      const key2 = service.generateApiKey();

      expect(key1.apiKey).not.toBe(key2.apiKey);
      expect(key1.secret).not.toBe(key2.secret);
    });

    it('should generate keys with correct length', () => {
      const result = service.generateApiKey();

      expect(result.apiKey.length).toBeGreaterThan(20);
      expect(result.secret.length).toBeGreaterThan(20);
    });
  });

  describe('validateApiKey', () => {
    it('should validate correct API key format', () => {
      const apiKey = 'sk_live_test123';
      const secret = 'secret123';

      const result = service.validateApiKey(apiKey, secret);

      expect(result).toBe(true);
    });

    it('should reject invalid API key format', () => {
      const apiKey = 'invalid-key';
      const secret = 'secret123';

      const result = service.validateApiKey(apiKey, secret);

      expect(result).toBe(false);
    });

    it('should reject API key without secret', () => {
      const apiKey = 'sk_live_test123';
      const secret = '';

      const result = service.validateApiKey(apiKey, secret);

      expect(result).toBe(false);
    });

    it('should handle null or undefined inputs', () => {
      expect(service.validateApiKey(null, 'secret')).toBe(false);
      expect(service.validateApiKey('apiKey', null)).toBe(false);
      expect(service.validateApiKey(undefined, 'secret')).toBe(false);
      expect(service.validateApiKey('apiKey', undefined)).toBe(false);
    });
  });

  describe('parseApiKey', () => {
    it('should parse valid API key', () => {
      const apiKey = 'sk_live_test123';
      const secret = 'secret123';
      const fullKey = `${apiKey}.${secret}`;

      const result = service.parseApiKey(fullKey);

      expect(result).toHaveProperty('apiKey');
      expect(result).toHaveProperty('secret');
      expect(result.apiKey).toBe(apiKey);
      expect(result.secret).toBe(secret);
    });

    it('should handle invalid API key format', () => {
      const invalidKey = 'invalid-key-format';

      const result = service.parseApiKey(invalidKey);

      expect(result).toBeNull();
    });

    it('should handle API key without secret', () => {
      const apiKey = 'sk_live_test123';

      const result = service.parseApiKey(apiKey);

      expect(result).toBeNull();
    });

    it('should handle empty or null input', () => {
      expect(service.parseApiKey('')).toBeNull();
      expect(service.parseApiKey(null)).toBeNull();
      expect(service.parseApiKey(undefined)).toBeNull();
    });
  });

  describe('hashSecret', () => {
    it('should hash secret consistently', () => {
      const secret = 'test-secret';
      const hash1 = service.hashSecret(secret);
      const hash2 = service.hashSecret(secret);

      expect(hash1).toBe(hash2);
    });

    it('should generate different hashes for different secrets', () => {
      const secret1 = 'secret1';
      const secret2 = 'secret2';
      const hash1 = service.hashSecret(secret1);
      const hash2 = service.hashSecret(secret2);

      expect(hash1).not.toBe(hash2);
    });

    it('should handle empty secret', () => {
      const secret = '';
      const hash = service.hashSecret(secret);

      expect(hash).toBeDefined();
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should handle null or undefined secret', () => {
      expect(() => service.hashSecret(null)).toThrow();
      expect(() => service.hashSecret(undefined)).toThrow();
    });
  });

  describe('verifySecret', () => {
    it('should verify correct secret', () => {
      const secret = 'test-secret';
      const hash = service.hashSecret(secret);

      const result = service.verifySecret(secret, hash);

      expect(result).toBe(true);
    });

    it('should reject incorrect secret', () => {
      const secret = 'test-secret';
      const wrongSecret = 'wrong-secret';
      const hash = service.hashSecret(secret);

      const result = service.verifySecret(wrongSecret, hash);

      expect(result).toBe(false);
    });

    it('should handle null or undefined inputs', () => {
      const secret = 'test-secret';
      const hash = service.hashSecret(secret);

      expect(service.verifySecret(null, hash)).toBe(false);
      expect(service.verifySecret(secret, null)).toBe(false);
      expect(service.verifySecret(undefined, hash)).toBe(false);
      expect(service.verifySecret(secret, undefined)).toBe(false);
    });
  });

  describe('isValidScope', () => {
    it('should validate correct scope format', () => {
      const validScopes = [
        'camera:read',
        'camera:write',
        'partner:read',
        'partner:write',
        'admin:read',
        'admin:write',
      ];

      validScopes.forEach(scope => {
        expect(service.isValidScope(scope)).toBe(true);
      });
    });

    it('should reject invalid scope format', () => {
      const invalidScopes = [
        'camera',
        'camera:',
        ':read',
        'camera:invalid',
        'invalid:read',
        'camera:read:write',
        '',
        'camera read',
        'camera-read',
      ];

      invalidScopes.forEach(scope => {
        expect(service.isValidScope(scope)).toBe(false);
      });
    });

    it('should handle null or undefined scope', () => {
      expect(service.isValidScope(null)).toBe(false);
      expect(service.isValidScope(undefined)).toBe(false);
    });
  });

  describe('validateScopes', () => {
    it('should validate array of scopes', () => {
      const scopes = ['camera:read', 'camera:write', 'partner:read'];

      const result = service.validateScopes(scopes);

      expect(result).toBe(true);
    });

    it('should reject array with invalid scopes', () => {
      const scopes = ['camera:read', 'invalid-scope', 'partner:read'];

      const result = service.validateScopes(scopes);

      expect(result).toBe(false);
    });

    it('should handle empty array', () => {
      const scopes = [];

      const result = service.validateScopes(scopes);

      expect(result).toBe(true);
    });

    it('should handle null or undefined array', () => {
      expect(service.validateScopes(null)).toBe(false);
      expect(service.validateScopes(undefined)).toBe(false);
    });
  });

  describe('checkScopePermission', () => {
    it('should check if scope has required permission', () => {
      const userScopes = ['camera:read', 'camera:write', 'partner:read'];
      const requiredScope = 'camera:read';

      const result = service.checkScopePermission(userScopes, requiredScope);

      expect(result).toBe(true);
    });

    it('should check if scope has required permission (write includes read)', () => {
      const userScopes = ['camera:write'];
      const requiredScope = 'camera:read';

      const result = service.checkScopePermission(userScopes, requiredScope);

      expect(result).toBe(true);
    });

    it('should reject if scope does not have required permission', () => {
      const userScopes = ['camera:read'];
      const requiredScope = 'camera:write';

      const result = service.checkScopePermission(userScopes, requiredScope);

      expect(result).toBe(false);
    });

    it('should reject if scope is not in user scopes', () => {
      const userScopes = ['camera:read'];
      const requiredScope = 'partner:read';

      const result = service.checkScopePermission(userScopes, requiredScope);

      expect(result).toBe(false);
    });

    it('should handle empty user scopes', () => {
      const userScopes = [];
      const requiredScope = 'camera:read';

      const result = service.checkScopePermission(userScopes, requiredScope);

      expect(result).toBe(false);
    });

    it('should handle null or undefined inputs', () => {
      const userScopes = ['camera:read'];
      const requiredScope = 'camera:read';

      expect(service.checkScopePermission(null, requiredScope)).toBe(false);
      expect(service.checkScopePermission(userScopes, null)).toBe(false);
      expect(service.checkScopePermission(undefined, requiredScope)).toBe(false);
      expect(service.checkScopePermission(userScopes, undefined)).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid input gracefully', () => {
      expect(() => service.hashSecret(null)).toThrow();
      expect(() => service.hashSecret(undefined)).toThrow();
    });

    it('should handle malformed API keys gracefully', () => {
      const malformedKeys = [
        'sk_live_',
        'sk_live_test123.',
        '.secret123',
        'sk_live_test123..secret123',
        'sk_live_test123.secret123.extra',
      ];

      malformedKeys.forEach(key => {
        expect(service.parseApiKey(key)).toBeNull();
      });
    });
  });

  describe('Performance', () => {
    it('should generate API keys quickly', () => {
      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        service.generateApiKey();
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should validate API keys quickly', () => {
      const apiKey = 'sk_live_test123';
      const secret = 'secret123';
      
      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        service.validateApiKey(apiKey, secret);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
