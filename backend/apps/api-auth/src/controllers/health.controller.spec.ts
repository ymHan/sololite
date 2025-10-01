import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('healthCheck', () => {
    it('헬스 체크 응답을 반환해야 함', async () => {
      const result = await controller.healthCheck();

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('message', 'Auth Service is healthy');
      expect(result).toHaveProperty('service', 'auth-service');
      expect(result).toHaveProperty('timestamp');
      expect(typeof result.timestamp).toBe('string');
    });

    it('ISO 형식의 타임스탬프를 포함해야 함', async () => {
      const result = await controller.healthCheck();

      expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
    });

    it('성공 상태 코드와 함께 응답해야 함', async () => {
      const result = await controller.healthCheck();

      expect(result.success).toBe(true);
      expect(result.message).toContain('healthy');
    });

    it('여러 번 호출해도 일관된 응답을 반환해야 함', async () => {
      const result1 = await controller.healthCheck();
      const result2 = await controller.healthCheck();

      expect(result1.success).toBe(result2.success);
      expect(result1.message).toBe(result2.message);
      expect(result1.service).toBe(result2.service);
    });

    it('서비스 이름을 정확히 반환해야 함', async () => {
      const result = await controller.healthCheck();

      expect(result.service).toBe('auth-service');
    });
  });

  describe('Performance', () => {
    it('헬스 체크가 빠르게 응답해야 함', async () => {
      const start = Date.now();
      await controller.healthCheck();
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(100); // 100ms 이내
    });

    it('동시 요청을 처리할 수 있어야 함', async () => {
      const promises = Array(10).fill(null).map(() => controller.healthCheck());
      const results = await Promise.all(promises);

      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result.success).toBe(true);
      });
    });
  });
});
