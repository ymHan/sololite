import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerUsageService } from './partner-usage.service';
import { PartnerAuditLogService } from './partner-audit-log.service';
import { PartnerUsage } from '@libs/entities/partner-service';
import { NotFoundException } from '@nestjs/common';

describe('PartnerUsageService', () => {
  let service: PartnerUsageService;
  let partnerUsageRepository: Repository<PartnerUsage>;
  let auditLogService: PartnerAuditLogService;

  const mockUsage = {
    id: 'usage-1',
    partner_id: 'partner-1',
    month: new Date('2024-01-01'),
    video_count: 10,
    storage_gb: 5.5,
    api_calls_count: 100,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockPartnerUsageRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn(),
      getRawMany: jest.fn(),
    })),
  };

  const mockAuditLogService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PartnerUsageService,
        {
          provide: getRepositoryToken(PartnerUsage),
          useValue: mockPartnerUsageRepository,
        },
        {
          provide: PartnerAuditLogService,
          useValue: mockAuditLogService,
        },
      ],
    }).compile();

    service = module.get<PartnerUsageService>(PartnerUsageService);
    partnerUsageRepository = module.get<Repository<PartnerUsage>>(getRepositoryToken(PartnerUsage));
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
