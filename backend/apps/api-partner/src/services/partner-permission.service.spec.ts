import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerPermissionService } from './partner-permission.service';
import { PartnerAuditLogService } from './partner-audit-log.service';
import { PartnerPermission } from '@libs/entities/partner-service';
import { NotFoundException } from '@nestjs/common';

describe('PartnerPermissionService', () => {
  let service: PartnerPermissionService;
  let partnerPermissionRepository: Repository<PartnerPermission>;
  let auditLogService: PartnerAuditLogService;

  const mockPermission = {
    id: 'permission-1',
    partner_id: 'partner-1',
    permission_key: 'video.upload',
    is_granted: true,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
  };

  const mockPartnerPermissionRepository = {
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
        PartnerPermissionService,
        {
          provide: getRepositoryToken(PartnerPermission),
          useValue: mockPartnerPermissionRepository,
        },
        {
          provide: PartnerAuditLogService,
          useValue: mockAuditLogService,
        },
      ],
    }).compile();

    service = module.get<PartnerPermissionService>(PartnerPermissionService);
    partnerPermissionRepository = module.get<Repository<PartnerPermission>>(
      getRepositoryToken(PartnerPermission),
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
