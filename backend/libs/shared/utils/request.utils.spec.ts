import { Request } from 'express';
import {
  extractUserAgent,
  extractIpAddress,
  extractRequestId,
  extractApiKey,
  extractBearerToken,
  extractRequestHeaders,
  extractQueryParams,
  extractRequestBody,
  sanitizeRequestData,
  validateRequestOrigin,
  getRequestTimestamp,
  isInternalRequest,
} from './request.utils';

describe('Request Utils', () => {
  let mockRequest: Partial<Request>;

  beforeEach(() => {
    mockRequest = {
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'x-forwarded-for': '192.168.1.1',
        'x-request-id': 'req-123',
        'authorization': 'Bearer token123',
        'x-api-key': 'api-key-123',
        'origin': 'https://example.com',
      },
      ip: '127.0.0.1',
      query: {
        page: '1',
        limit: '10',
        search: 'test',
      },
      body: {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'secret123',
      },
      method: 'POST',
      url: '/api/users',
    };
  });

  describe('extractUserAgent', () => {
    it('should extract user agent from headers', () => {
      const result = extractUserAgent(mockRequest as Request);

      expect(result).toBe('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    });

    it('should return empty string if user agent not found', () => {
      delete mockRequest.headers!['user-agent'];

      const result = extractUserAgent(mockRequest as Request);

      expect(result).toBe('');
    });

    it('should handle missing headers', () => {
      mockRequest.headers = {};

      const result = extractUserAgent(mockRequest as Request);

      expect(result).toBe('');
    });

    it('should handle null request', () => {
      const result = extractUserAgent(null as any);

      expect(result).toBe('');
    });
  });

  describe('extractIpAddress', () => {
    it('should extract IP from x-forwarded-for header', () => {
      const result = extractIpAddress(mockRequest as Request);

      expect(result).toBe('192.168.1.1');
    });

    it('should fallback to req.ip if x-forwarded-for not available', () => {
      delete mockRequest.headers!['x-forwarded-for'];

      const result = extractIpAddress(mockRequest as Request);

      expect(result).toBe('127.0.0.1');
    });

    it('should return unknown if no IP available', () => {
      delete mockRequest.headers!['x-forwarded-for'];
      delete mockRequest.ip;

      const result = extractIpAddress(mockRequest as Request);

      expect(result).toBe('unknown');
    });

    it('should handle null request', () => {
      const result = extractIpAddress(null as any);

      expect(result).toBe('unknown');
    });
  });

  describe('extractRequestId', () => {
    it('should extract request ID from headers', () => {
      const result = extractRequestId(mockRequest as Request);

      expect(result).toBe('req-123');
    });

    it('should return empty string if request ID not found', () => {
      delete mockRequest.headers!['x-request-id'];

      const result = extractRequestId(mockRequest as Request);

      expect(result).toBe('');
    });

    it('should handle null request', () => {
      const result = extractRequestId(null as any);

      expect(result).toBe('');
    });
  });

  describe('extractApiKey', () => {
    it('should extract API key from headers', () => {
      const result = extractApiKey(mockRequest as Request);

      expect(result).toBe('api-key-123');
    });

    it('should return empty string if API key not found', () => {
      delete mockRequest.headers!['x-api-key'];

      const result = extractApiKey(mockRequest as Request);

      expect(result).toBe('');
    });

    it('should handle null request', () => {
      const result = extractApiKey(null as any);

      expect(result).toBe('');
    });
  });

  describe('extractBearerToken', () => {
    it('should extract bearer token from authorization header', () => {
      const result = extractBearerToken(mockRequest as Request);

      expect(result).toBe('token123');
    });

    it('should return empty string if authorization header not found', () => {
      delete mockRequest.headers!['authorization'];

      const result = extractBearerToken(mockRequest as Request);

      expect(result).toBe('');
    });

    it('should return empty string if authorization header is not bearer type', () => {
      mockRequest.headers!['authorization'] = 'Basic dXNlcjpwYXNz';

      const result = extractBearerToken(mockRequest as Request);

      expect(result).toBe('');
    });

    it('should handle null request', () => {
      const result = extractBearerToken(null as any);

      expect(result).toBe('');
    });
  });

  describe('extractRequestHeaders', () => {
    it('should extract all headers', () => {
      const result = extractRequestHeaders(mockRequest as Request);

      expect(result).toEqual(mockRequest.headers);
    });

    it('should return empty object if headers not available', () => {
      mockRequest.headers = {};

      const result = extractRequestHeaders(mockRequest as Request);

      expect(result).toEqual({});
    });

    it('should handle null request', () => {
      const result = extractRequestHeaders(null as any);

      expect(result).toEqual({});
    });
  });

  describe('extractQueryParams', () => {
    it('should extract query parameters', () => {
      const result = extractQueryParams(mockRequest as Request);

      expect(result).toEqual({
        page: '1',
        limit: '10',
        search: 'test',
      });
    });

    it('should return empty object if query not available', () => {
      mockRequest.query = {};

      const result = extractQueryParams(mockRequest as Request);

      expect(result).toEqual({});
    });

    it('should handle null request', () => {
      const result = extractQueryParams(null as any);

      expect(result).toEqual({});
    });
  });

  describe('extractRequestBody', () => {
    it('should extract request body', () => {
      const result = extractRequestBody(mockRequest as Request);

      expect(result).toEqual({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'secret123',
      });
    });

    it('should return empty object if body not available', () => {
      mockRequest.body = {};

      const result = extractRequestBody(mockRequest as Request);

      expect(result).toEqual({});
    });

    it('should handle null request', () => {
      const result = extractRequestBody(null as any);

      expect(result).toEqual({});
    });
  });

  describe('sanitizeRequestData', () => {
    it('should sanitize request data by removing sensitive fields', () => {
      const data = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'secret123',
        confirmPassword: 'secret123',
        token: 'token123',
        apiKey: 'api-key-123',
      };

      const result = sanitizeRequestData(data);

      expect(result).toEqual({
        name: 'John Doe',
        email: 'john@example.com',
        password: '[REDACTED]',
        confirmPassword: '[REDACTED]',
        token: '[REDACTED]',
        apiKey: '[REDACTED]',
      });
    });

    it('should handle empty object', () => {
      const result = sanitizeRequestData({});

      expect(result).toEqual({});
    });

    it('should handle null data', () => {
      const result = sanitizeRequestData(null as any);

      expect(result).toEqual({});
    });

    it('should handle nested objects', () => {
      const data = {
        user: {
          name: 'John Doe',
          password: 'secret123',
        },
        token: 'token123',
      };

      const result = sanitizeRequestData(data);

      expect(result).toEqual({
        user: {
          name: 'John Doe',
          password: '[REDACTED]',
        },
        token: '[REDACTED]',
      });
    });
  });

  describe('validateRequestOrigin', () => {
    it('should validate request origin', () => {
      const result = validateRequestOrigin(mockRequest as Request);

      expect(result).toBe(true);
    });

    it('should return false for invalid origin', () => {
      mockRequest.headers!['origin'] = 'https://malicious.com';

      const result = validateRequestOrigin(mockRequest as Request);

      expect(result).toBe(false);
    });

    it('should return true for missing origin', () => {
      delete mockRequest.headers!['origin'];

      const result = validateRequestOrigin(mockRequest as Request);

      expect(result).toBe(true);
    });

    it('should handle null request', () => {
      const result = validateRequestOrigin(null as any);

      expect(result).toBe(false);
    });
  });

  describe('getRequestTimestamp', () => {
    it('should return current timestamp', () => {
      const result = getRequestTimestamp();

      expect(result).toBeInstanceOf(Date);
      expect(result.getTime()).toBeLessThanOrEqual(Date.now());
    });

    it('should return different timestamps', () => {
      const timestamp1 = getRequestTimestamp();
      const timestamp2 = getRequestTimestamp();

      expect(timestamp1.getTime()).toBeLessThanOrEqual(timestamp2.getTime());
    });
  });

  describe('isInternalRequest', () => {
    it('should identify internal request', () => {
      mockRequest.headers!['x-internal-request'] = 'true';

      const result = isInternalRequest(mockRequest as Request);

      expect(result).toBe(true);
    });

    it('should identify external request', () => {
      delete mockRequest.headers!['x-internal-request'];

      const result = isInternalRequest(mockRequest as Request);

      expect(result).toBe(false);
    });

    it('should handle null request', () => {
      const result = isInternalRequest(null as any);

      expect(result).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed request objects', () => {
      const malformedRequest = {
        headers: null,
        ip: null,
        query: null,
        body: null,
      } as any;

      expect(extractUserAgent(malformedRequest)).toBe('');
      expect(extractIpAddress(malformedRequest)).toBe('unknown');
      expect(extractRequestId(malformedRequest)).toBe('');
      expect(extractApiKey(malformedRequest)).toBe('');
      expect(extractBearerToken(malformedRequest)).toBe('');
      expect(extractRequestHeaders(malformedRequest)).toEqual({});
      expect(extractQueryParams(malformedRequest)).toEqual({});
      expect(extractRequestBody(malformedRequest)).toEqual({});
      expect(validateRequestOrigin(malformedRequest)).toBe(false);
      expect(isInternalRequest(malformedRequest)).toBe(false);
    });

    it('should handle undefined values gracefully', () => {
      const requestWithUndefined = {
        headers: {
          'user-agent': undefined,
          'x-forwarded-for': undefined,
          'x-request-id': undefined,
          'authorization': undefined,
          'x-api-key': undefined,
          'origin': undefined,
        },
        ip: undefined,
        query: undefined,
        body: undefined,
      } as any;

      expect(extractUserAgent(requestWithUndefined)).toBe('');
      expect(extractIpAddress(requestWithUndefined)).toBe('unknown');
      expect(extractRequestId(requestWithUndefined)).toBe('');
      expect(extractApiKey(requestWithUndefined)).toBe('');
      expect(extractBearerToken(requestWithUndefined)).toBe('');
      expect(extractRequestHeaders(requestWithUndefined)).toEqual({});
      expect(extractQueryParams(requestWithUndefined)).toEqual({});
      expect(extractRequestBody(requestWithUndefined)).toEqual({});
      expect(validateRequestOrigin(requestWithUndefined)).toBe(false);
      expect(isInternalRequest(requestWithUndefined)).toBe(false);
    });
  });

  describe('Performance', () => {
    it('should handle large request objects efficiently', () => {
      const largeRequest = {
        headers: Object.fromEntries(
          Array.from({ length: 1000 }, (_, i) => [`header${i}`, `value${i}`])
        ),
        query: Object.fromEntries(
          Array.from({ length: 1000 }, (_, i) => [`param${i}`, `value${i}`])
        ),
        body: Object.fromEntries(
          Array.from({ length: 1000 }, (_, i) => [`field${i}`, `value${i}`])
        ),
      } as any;

      const start = Date.now();

      extractRequestHeaders(largeRequest);
      extractQueryParams(largeRequest);
      extractRequestBody(largeRequest);

      const duration = Date.now() - start;

      expect(duration).toBeLessThan(100); // Should complete within 100ms
    });

    it('should handle concurrent requests efficiently', () => {
      const requests = Array.from({ length: 100 }, (_, i) => ({
        headers: { 'user-agent': `agent${i}` },
        ip: `192.168.1.${i}`,
        query: { param: `value${i}` },
        body: { field: `value${i}` },
      })) as any[];

      const start = Date.now();

      requests.forEach(req => {
        extractUserAgent(req);
        extractIpAddress(req);
        extractQueryParams(req);
        extractRequestBody(req);
      });

      const duration = Date.now() - start;

      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });
});
