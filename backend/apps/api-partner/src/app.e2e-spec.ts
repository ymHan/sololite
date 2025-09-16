import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { PartnerService } from './services/partner.service';
import { PartnerSettingService } from './services/partner-setting.service';
import { PartnerPermissionService } from './services/partner-permission.service';
import { PartnerUsageService } from './services/partner-usage.service';
import { PartnerAuditLogService } from './services/partner-audit-log.service';

describe('Partner Service (e2e)', () => {
  let app: INestApplication;
  let partnerService: PartnerService;
  let partnerSettingService: PartnerSettingService;
  let partnerPermissionService: PartnerPermissionService;
  let partnerUsageService: PartnerUsageService;
  let partnerAuditLogService: PartnerAuditLogService;
  let configService: ConfigService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    partnerService = moduleFixture.get<PartnerService>(PartnerService);
    partnerSettingService = moduleFixture.get<PartnerSettingService>(PartnerSettingService);
    partnerPermissionService =
      moduleFixture.get<PartnerPermissionService>(PartnerPermissionService);
    partnerUsageService = moduleFixture.get<PartnerUsageService>(PartnerUsageService);
    partnerAuditLogService = moduleFixture.get<PartnerAuditLogService>(PartnerAuditLogService);
    configService = moduleFixture.get<ConfigService>(ConfigService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Partner Management', () => {
    let createdPartnerId: string;

    it('should create a partner', async () => {
      const createPartnerDto = {
        name: 'E2E Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'e2e-test-user',
      };

      const partner = await partnerService.create(createPartnerDto);
      expect(partner).toBeDefined();
      expect(partner.name).toBe('E2E Test Partner');
      expect(partner.api_key).toHaveLength(64);
      expect(partner.is_active).toBe(true);

      createdPartnerId = partner.id;
    });

    it('should find partner by id', async () => {
      const partner = await partnerService.findById(createdPartnerId);
      expect(partner).toBeDefined();
      expect(partner.id).toBe(createdPartnerId);
      expect(partner.name).toBe('E2E Test Partner');
    });

    it('should update partner', async () => {
      const updateData = {
        name: 'Updated E2E Test Partner',
        is_active: false,
        updated_by: 'e2e-test-user',
      };

      const updatedPartner = await partnerService.update(createdPartnerId, updateData);
      expect(updatedPartner.name).toBe('Updated E2E Test Partner');
      expect(updatedPartner.is_active).toBe(false);
    });

    it('should list partners with pagination', async () => {
      const result = await partnerService.findAll({
        page: 1,
        pageSize: 10,
        search: '',
        is_active: undefined,
      });

      expect(result.data).toBeDefined();
      expect(result.total).toBeGreaterThanOrEqual(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(10);
    });

    it('should rotate API key', async () => {
      const originalApiKey = (await partnerService.findById(createdPartnerId)).api_key;
      const rotatedPartner = await partnerService.rotateApiKey(createdPartnerId, 'e2e-test-user');

      expect(rotatedPartner.api_key).not.toBe(originalApiKey);
      expect(rotatedPartner.api_key).toHaveLength(64);
    });
  });

  describe('Partner Settings Management', () => {
    let createdPartnerId: string;
    let createdSettingId: string;

    beforeAll(async () => {
      // Create a partner for settings testing
      const partner = await partnerService.create({
        name: 'Settings Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'e2e-test-user',
      });
      createdPartnerId = partner.id;
    });

    it('should create partner setting', async () => {
      const createSettingDto = {
        partner_id: createdPartnerId,
        setting_key: 'max_video_duration_minutes',
        setting_value: { value: 120 },
      };

      const setting = await partnerSettingService.create(createSettingDto);
      expect(setting).toBeDefined();
      expect(setting.partner_id).toBe(createdPartnerId);
      expect(setting.setting_key).toBe('max_video_duration_minutes');
      expect(setting.setting_value).toEqual({ value: 120 });

      createdSettingId = setting.id;
    });

    it('should find settings by partner id', async () => {
      const settings = await partnerSettingService.findByPartnerId(createdPartnerId);
      expect(settings).toBeDefined();
      expect(settings.length).toBeGreaterThan(0);
    });

    it('should find setting by key', async () => {
      const setting = await partnerSettingService.findByKey(
        createdPartnerId,
        'max_video_duration_minutes',
      );
      expect(setting).toBeDefined();
      expect(setting.setting_key).toBe('max_video_duration_minutes');
    });

    it('should update setting', async () => {
      const updateData = {
        setting_value: { value: 180 },
        updated_by: 'e2e-test-user',
      };

      const updatedSetting = await partnerSettingService.update(createdSettingId, updateData);
      expect(updatedSetting.setting_value).toEqual({ value: 180 });
    });

    it('should bulk update settings', async () => {
      const settings = {
        max_video_duration_minutes: { value: 240 },
        allowed_formats: { value: ['mp4', 'webm', 'avi'] },
      };

      const result = await partnerSettingService.bulkUpdate(
        createdPartnerId,
        settings,
        'e2e-test-user',
      );
      expect(result).toBeDefined();
    });
  });

  describe('Partner Permissions Management', () => {
    let createdPartnerId: string;
    let createdPermissionId: string;

    beforeAll(async () => {
      // Create a partner for permissions testing
      const partner = await partnerService.create({
        name: 'Permissions Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'e2e-test-user',
      });
      createdPartnerId = partner.id;
    });

    it('should set permission', async () => {
      const setPermissionDto = {
        partner_id: createdPartnerId,
        permission_key: 'video.upload',
        is_granted: true,
      };

      const permission = await partnerPermissionService.setPermission(setPermissionDto);
      expect(permission).toBeDefined();
      expect(permission.partner_id).toBe(createdPartnerId);
      expect(permission.permission_key).toBe('video.upload');
      expect(permission.is_granted).toBe(true);

      createdPermissionId = permission.id;
    });

    it('should get permissions', async () => {
      const permissions = await partnerPermissionService.getPermissions(createdPartnerId);
      expect(permissions).toBeDefined();
      expect(permissions.length).toBeGreaterThan(0);
    });

    it('should check permission', async () => {
      const hasPermission = await partnerPermissionService.checkPermission(
        createdPartnerId,
        'video.upload',
      );
      expect(hasPermission).toBe(true);

      const noPermission = await partnerPermissionService.checkPermission(
        createdPartnerId,
        'non.existent',
      );
      expect(noPermission).toBe(false);
    });

    it('should set multiple permissions', async () => {
      const permissions = {
        'video.download': true,
        'clip.create': false,
        'thumbnail.generate': true,
      };

      const result = await partnerPermissionService.setMultiplePermissions(
        createdPartnerId,
        permissions,
        'e2e-test-user',
      );
      expect(result).toBeDefined();
    });

    it('should check multiple permissions', async () => {
      const permissions = ['video.upload', 'video.download', 'clip.create'];
      const result = await partnerPermissionService.checkMultiplePermissions(
        createdPartnerId,
        permissions,
      );
      expect(result).toBeDefined();
      expect(result['video.upload']).toBe(true);
      expect(result['video.download']).toBe(true);
      expect(result['clip.create']).toBe(false);
    });
  });

  describe('Partner Usage Tracking', () => {
    let createdPartnerId: string;

    beforeAll(async () => {
      // Create a partner for usage testing
      const partner = await partnerService.create({
        name: 'Usage Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'e2e-test-user',
      });
      createdPartnerId = partner.id;
    });

    it('should record usage', async () => {
      const recordUsageDto = {
        partner_id: createdPartnerId,
        month: '2024-01-01',
        video_count: 10,
        storage_gb: 5.5,
        api_calls_count: 100,
      };

      const usage = await partnerUsageService.recordUsage(recordUsageDto);
      expect(usage).toBeDefined();
      expect(usage.partner_id).toBe(createdPartnerId);
      expect(usage.video_count).toBe(10);
      expect(usage.storage_gb).toBe(5.5);
      expect(usage.api_calls_count).toBe(100);
    });

    it('should get usage for specific month', async () => {
      const usage = await partnerUsageService.getUsage(createdPartnerId, '2024-01-01');
      expect(usage).toBeDefined();
      expect(usage.partner_id).toBe(createdPartnerId);
    });

    it('should get usage history', async () => {
      const history = await partnerUsageService.getUsageHistory(
        createdPartnerId,
        '2024-01-01',
        '2024-12-01',
        0,
        10,
      );
      expect(history.data).toBeDefined();
      expect(history.total).toBeGreaterThanOrEqual(1);
    });

    it('should get usage statistics', async () => {
      const stats = await partnerUsageService.getUsageStats(createdPartnerId, 12);
      expect(stats).toBeDefined();
      expect(stats.total_videos).toBeGreaterThanOrEqual(0);
      expect(stats.total_storage).toBeGreaterThanOrEqual(0);
      expect(stats.total_api_calls).toBeGreaterThanOrEqual(0);
    });

    it('should get usage trends', async () => {
      const trends = await partnerUsageService.getUsageTrends(createdPartnerId, 3);
      expect(trends).toBeDefined();
      expect(trends.trend_percentage).toBeDefined();
    });
  });

  describe('Audit Logging', () => {
    let createdPartnerId: string;

    beforeAll(async () => {
      // Create a partner for audit testing
      const partner = await partnerService.create({
        name: 'Audit Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'e2e-test-user',
      });
      createdPartnerId = partner.id;
    });

    it('should create audit log', async () => {
      const auditLogDto = {
        partner_id: createdPartnerId,
        action: 'test_action',
        actor_id: 'e2e-test-user',
        old_values: { name: 'Old Name' },
        new_values: { name: 'New Name' },
        ip_address: '127.0.0.1',
        user_agent: 'E2E Test Agent',
      };

      const auditLog = await partnerAuditLogService.create(auditLogDto);
      expect(auditLog).toBeDefined();
      expect(auditLog.partner_id).toBe(createdPartnerId);
      expect(auditLog.action).toBe('test_action');
    });

    it('should get audit logs by partner', async () => {
      const logs = await partnerAuditLogService.findByPartnerId(createdPartnerId, 0, 10);
      expect(logs.data).toBeDefined();
      expect(logs.total).toBeGreaterThanOrEqual(1);
    });

    it('should get audit log summary', async () => {
      const summary = await partnerAuditLogService.getAuditSummary(createdPartnerId, 30);
      expect(summary).toBeDefined();
      expect(summary.total_actions).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle partner not found', async () => {
      await expect(partnerService.findById('non-existent-id')).rejects.toThrow();
    });

    it('should handle duplicate partner name', async () => {
      const createPartnerDto = {
        name: 'Duplicate Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'e2e-test-user',
      };

      await partnerService.create(createPartnerDto);
      await expect(partnerService.create(createPartnerDto)).rejects.toThrow();
    });
  });

  describe('Performance Tests', () => {
    it('should handle concurrent partner creation', async () => {
      const promises = Array.from({ length: 5 }, (_, i) =>
        partnerService.create({
          name: `Concurrent Test Partner ${i}`,
          api_key_expires_at: null,
          is_active: true,
          created_by: 'e2e-test-user',
        }),
      );

      const results = await Promise.all(promises);
      expect(results).toHaveLength(5);
      results.forEach((result, index) => {
        expect(result.name).toBe(`Concurrent Test Partner ${index}`);
      });
    });

    it('should handle bulk operations efficiently', async () => {
      const startTime = Date.now();

      // Create partner
      const partner = await partnerService.create({
        name: 'Bulk Test Partner',
        api_key_expires_at: null,
        is_active: true,
        created_by: 'e2e-test-user',
      });

      // Bulk create settings
      const settings = {
        max_video_duration_minutes: { value: 120 },
        allowed_formats: { value: ['mp4', 'webm'] },
        auto_thumbnail_generation: { value: true },
      };
      await partnerSettingService.bulkUpdate(partner.id, settings, 'e2e-test-user');

      // Bulk create permissions
      const permissions = {
        'video.upload': true,
        'video.download': true,
        'clip.create': true,
        'thumbnail.generate': true,
      };
      await partnerPermissionService.setMultiplePermissions(
        partner.id,
        permissions,
        'e2e-test-user',
      );

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within reasonable time (5 seconds)
      expect(duration).toBeLessThan(5000);
    });
  });
});
