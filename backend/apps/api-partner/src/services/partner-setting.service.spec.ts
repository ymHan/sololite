import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerSettingService } from './partner-setting.service';
import { PartnerAuditLogService } from './partner-audit-log.service';
import { PartnerSetting } from '@libs/entities/partner-service';
import { NotFoundException } from '@nestjs/common';

describe('PartnerSettingService', () => {
  let service: PartnerSettingService;
  let partnerSettingRepository: Repository<PartnerSetting>;
  let auditLogService: PartnerAuditLogService;

  const mockSetting = {
    id: 'setting-1',
    partner_id: 'partner-1',
    setting_key: 'max_video_duration_minutes',
    setting_value: { value: 120 },
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
  };

  const mockPartnerSettingRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    })),
  };

  const mockAuditLogService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PartnerSettingService,
        {
          provide: getRepositoryToken(PartnerSetting),
          useValue: mockPartnerSettingRepository,
        },
        {
          provide: PartnerAuditLogService,
          useValue: mockAuditLogService,
        },
      ],
    }).compile();

    service = module.get<PartnerSettingService>(PartnerSettingService);
    partnerSettingRepository = module.get<Repository<PartnerSetting>>(
      getRepositoryToken(PartnerSetting),
    );
    auditLogService = module.get<PartnerAuditLogService>(PartnerAuditLogService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('service initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });
});
