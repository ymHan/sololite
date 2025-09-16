import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SignatureService } from './signature.service';

describe('SignatureService', () => {
  let service: SignatureService;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SignatureService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('test-secret-key'),
          },
        },
      ],
    }).compile();

    service = module.get<SignatureService>(SignatureService);
    configService = module.get(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateSignature', () => {
    const mockRequest = {
      url: 'https://example.com/test',
      partnerId: 'test-partner',
      expiresAt: new Date('2024-12-31T23:59:59Z'),
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should generate signature for valid request', async () => {
      const result = await service.generateSignature(mockRequest);

      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should generate different signatures for different URLs', async () => {
      const request1 = { ...mockRequest, url: 'https://example.com/test1' };
      const request2 = { ...mockRequest, url: 'https://example.com/test2' };

      const signature1 = await service.generateSignature(request1);
      const signature2 = await service.generateSignature(request2);

      expect(signature1).not.toBe(signature2);
    });

    it('should generate different signatures for different partner IDs', async () => {
      const request1 = { ...mockRequest, partnerId: 'partner-1' };
      const request2 = { ...mockRequest, partnerId: 'partner-2' };

      const signature1 = await service.generateSignature(request1);
      const signature2 = await service.generateSignature(request2);

      expect(signature1).not.toBe(signature2);
    });

    it('should generate different signatures for different expiration times', async () => {
      const request1 = { ...mockRequest, expiresAt: new Date('2024-12-31T23:59:59Z') };
      const request2 = { ...mockRequest, expiresAt: new Date('2024-12-31T23:59:58Z') };

      const signature1 = await service.generateSignature(request1);
      const signature2 = await service.generateSignature(request2);

      expect(signature1).not.toBe(signature2);
    });
  });

  describe('verifySignature', () => {
    const mockRequest = {
      url: 'https://example.com/test',
      partnerId: 'test-partner',
      expiresAt: new Date('2024-12-31T23:59:59Z'),
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should verify valid signature', async () => {
      const signature = await service.generateSignature(mockRequest);
      const isValid = await service.verifySignature({
        ...mockRequest,
        signature,
      });

      expect(isValid).toBe(true);
    });

    it('should reject invalid signature', async () => {
      const isValid = await service.verifySignature({
        ...mockRequest,
        signature: 'invalid-signature',
      });

      expect(isValid).toBe(false);
    });

    it('should reject expired signature', async () => {
      const expiredRequest = {
        ...mockRequest,
        expiresAt: new Date('2020-01-01T00:00:00Z'), // Past date
      };

      const signature = await service.generateSignature(expiredRequest);
      const isValid = await service.verifySignature({
        ...expiredRequest,
        signature,
      });

      expect(isValid).toBe(false);
    });
  });

  describe('generateRandomKey', () => {
    it('should generate random key', () => {
      const key1 = (service as any).generateRandomKey();
      const key2 = (service as any).generateRandomKey();

      expect(key1).toBeDefined();
      expect(key2).toBeDefined();
      expect(key1).not.toBe(key2);
      expect(typeof key1).toBe('string');
      expect(typeof key2).toBe('string');
    });

    it('should generate keys of correct length', () => {
      const key = (service as any).generateRandomKey();
      expect(key.length).toBe(64); // Default length
    });
  });

  describe('rotateSignatureKey', () => {
    it('should rotate signature key', async () => {
      await expect(service.rotateSignatureKey()).resolves.not.toThrow();
    });

    it('should handle rotation errors gracefully', async () => {
      // Mock an error scenario
      jest.spyOn(service as any, 'generateRandomKey').mockImplementation(() => {
        throw new Error('Key generation failed');
      });

      await expect(service.rotateSignatureKey()).rejects.toThrow('Key generation failed');
    });
  });
});
