import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { MediaRouterService } from '../services/media-router.service';
import { StreamService } from '../services/stream.service';

describe('HealthController', () => {
  let controller: HealthController;

  const mockMediaRouterService = {
    listRoutes: jest.fn(),
  };

  const mockStreamService = {
    listStreams: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: MediaRouterService,
          useValue: mockMediaRouterService,
        },
        {
          provide: StreamService,
          useValue: mockStreamService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);

    // 기본 모의 반환값 설정
    mockMediaRouterService.listRoutes.mockResolvedValue({ routes: [], total: 0 });
    mockStreamService.listStreams.mockResolvedValue({ streams: [], total: 0 });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('checkHealth', () => {
    it('헬스 체크 응답을 반환해야 함', async () => {
      const result = await controller.checkHealth();

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('service', 'api-media-router');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('version', '1.0.0');
      expect(result).toHaveProperty('status', 'healthy');
    });

    it('타임스탬프가 ISO 형식이어야 함', async () => {
      const result = await controller.checkHealth();

      expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('checkReady', () => {
    it('준비 상태를 확인해야 함', async () => {
      const result = await controller.checkReady();

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('service', 'api-media-router');
      expect(result).toHaveProperty('status');
    });
  });

  describe('checkLive', () => {
    it('생존 상태를 확인해야 함', async () => {
      const result = await controller.checkLive();

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('status', 'alive');
    });
  });
});
