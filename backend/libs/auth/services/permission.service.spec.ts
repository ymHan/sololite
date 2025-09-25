import { Test, TestingModule } from '@nestjs/testing';
import { PermissionService } from '../services/permission.service';

describe('PermissionService', () => {
  let service: PermissionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PermissionService],
    }).compile();

    service = module.get<PermissionService>(PermissionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('checkPermission', () => {
    it('should check user permission successfully', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'read';

      const mockPermission = {
        userId,
        resource,
        action,
        granted: true,
        grantedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserPermission').mockResolvedValue(mockPermission);

      const result = await service.checkPermission(userId, resource, action);

      expect(result).toBe(true);
    });

    it('should deny permission for non-existent user', async () => {
      const userId = 'non-existent';
      const resource = 'camera';
      const action = 'read';

      jest.spyOn(service as any, 'findUserPermission').mockResolvedValue(null);

      const result = await service.checkPermission(userId, resource, action);

      expect(result).toBe(false);
    });

    it('should deny permission for revoked access', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'read';

      const mockPermission = {
        userId,
        resource,
        action,
        granted: false,
        revokedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserPermission').mockResolvedValue(mockPermission);

      const result = await service.checkPermission(userId, resource, action);

      expect(result).toBe(false);
    });
  });

  describe('grantPermission', () => {
    it('should grant permission to user', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'write';
      const grantedBy = 'admin123';

      const mockPermission = {
        id: 'perm123',
        userId,
        resource,
        action,
        granted: true,
        grantedBy,
        grantedAt: new Date(),
      };

      jest.spyOn(service as any, 'createPermission').mockResolvedValue(mockPermission);

      const result = await service.grantPermission(userId, resource, action, grantedBy);

      expect(result).toEqual(mockPermission);
    });

    it('should handle permission grant failure', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'write';
      const grantedBy = 'admin123';

      jest.spyOn(service as any, 'createPermission').mockRejectedValue(new Error('Database error'));

      await expect(service.grantPermission(userId, resource, action, grantedBy)).rejects.toThrow('Database error');
    });
  });

  describe('revokePermission', () => {
    it('should revoke permission from user', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'write';
      const revokedBy = 'admin123';

      const mockPermission = {
        id: 'perm123',
        userId,
        resource,
        action,
        granted: false,
        revokedBy,
        revokedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserPermission').mockResolvedValue({ id: 'perm123' });
      jest.spyOn(service as any, 'updatePermission').mockResolvedValue(mockPermission);

      const result = await service.revokePermission(userId, resource, action, revokedBy);

      expect(result).toEqual(mockPermission);
    });

    it('should throw error for non-existent permission', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'write';
      const revokedBy = 'admin123';

      jest.spyOn(service as any, 'findUserPermission').mockResolvedValue(null);

      await expect(service.revokePermission(userId, resource, action, revokedBy)).rejects.toThrow('Permission not found');
    });
  });

  describe('getUserPermissions', () => {
    it('should return user permissions', async () => {
      const userId = 'user123';
      const mockPermissions = [
        { id: 'perm1', resource: 'camera', action: 'read', granted: true },
        { id: 'perm2', resource: 'camera', action: 'write', granted: true },
        { id: 'perm3', resource: 'partner', action: 'read', granted: false },
      ];

      jest.spyOn(service as any, 'findUserPermissions').mockResolvedValue(mockPermissions);

      const result = await service.getUserPermissions(userId);

      expect(result).toEqual(mockPermissions);
      expect(result.length).toBe(3);
    });

    it('should return empty array for user with no permissions', async () => {
      const userId = 'user123';

      jest.spyOn(service as any, 'findUserPermissions').mockResolvedValue([]);

      const result = await service.getUserPermissions(userId);

      expect(result).toEqual([]);
    });
  });

  describe('getResourcePermissions', () => {
    it('should return resource permissions', async () => {
      const resource = 'camera';
      const mockPermissions = [
        { id: 'perm1', userId: 'user1', action: 'read', granted: true },
        { id: 'perm2', userId: 'user2', action: 'write', granted: true },
        { id: 'perm3', userId: 'user3', action: 'read', granted: false },
      ];

      jest.spyOn(service as any, 'findResourcePermissions').mockResolvedValue(mockPermissions);

      const result = await service.getResourcePermissions(resource);

      expect(result).toEqual(mockPermissions);
      expect(result.length).toBe(3);
    });

    it('should return empty array for resource with no permissions', async () => {
      const resource = 'non-existent-resource';

      jest.spyOn(service as any, 'findResourcePermissions').mockResolvedValue([]);

      const result = await service.getResourcePermissions(resource);

      expect(result).toEqual([]);
    });
  });

  describe('checkRolePermission', () => {
    it('should check role permission successfully', async () => {
      const roleId = 'role123';
      const resource = 'camera';
      const action = 'read';

      const mockRolePermission = {
        roleId,
        resource,
        action,
        granted: true,
        grantedAt: new Date(),
      };

      jest.spyOn(service as any, 'findRolePermission').mockResolvedValue(mockRolePermission);

      const result = await service.checkRolePermission(roleId, resource, action);

      expect(result).toBe(true);
    });

    it('should deny permission for non-existent role', async () => {
      const roleId = 'non-existent';
      const resource = 'camera';
      const action = 'read';

      jest.spyOn(service as any, 'findRolePermission').mockResolvedValue(null);

      const result = await service.checkRolePermission(roleId, resource, action);

      expect(result).toBe(false);
    });
  });

  describe('grantRolePermission', () => {
    it('should grant permission to role', async () => {
      const roleId = 'role123';
      const resource = 'camera';
      const action = 'write';
      const grantedBy = 'admin123';

      const mockRolePermission = {
        id: 'role-perm123',
        roleId,
        resource,
        action,
        granted: true,
        grantedBy,
        grantedAt: new Date(),
      };

      jest.spyOn(service as any, 'createRolePermission').mockResolvedValue(mockRolePermission);

      const result = await service.grantRolePermission(roleId, resource, action, grantedBy);

      expect(result).toEqual(mockRolePermission);
    });

    it('should handle role permission grant failure', async () => {
      const roleId = 'role123';
      const resource = 'camera';
      const action = 'write';
      const grantedBy = 'admin123';

      jest.spyOn(service as any, 'createRolePermission').mockRejectedValue(new Error('Database error'));

      await expect(service.grantRolePermission(roleId, resource, action, grantedBy)).rejects.toThrow('Database error');
    });
  });

  describe('revokeRolePermission', () => {
    it('should revoke permission from role', async () => {
      const roleId = 'role123';
      const resource = 'camera';
      const action = 'write';
      const revokedBy = 'admin123';

      const mockRolePermission = {
        id: 'role-perm123',
        roleId,
        resource,
        action,
        granted: false,
        revokedBy,
        revokedAt: new Date(),
      };

      jest.spyOn(service as any, 'findRolePermission').mockResolvedValue({ id: 'role-perm123' });
      jest.spyOn(service as any, 'updateRolePermission').mockResolvedValue(mockRolePermission);

      const result = await service.revokeRolePermission(roleId, resource, action, revokedBy);

      expect(result).toEqual(mockRolePermission);
    });

    it('should throw error for non-existent role permission', async () => {
      const roleId = 'role123';
      const resource = 'camera';
      const action = 'write';
      const revokedBy = 'admin123';

      jest.spyOn(service as any, 'findRolePermission').mockResolvedValue(null);

      await expect(service.revokeRolePermission(roleId, resource, action, revokedBy)).rejects.toThrow('Role permission not found');
    });
  });

  describe('getRolePermissions', () => {
    it('should return role permissions', async () => {
      const roleId = 'role123';
      const mockPermissions = [
        { id: 'role-perm1', resource: 'camera', action: 'read', granted: true },
        { id: 'role-perm2', resource: 'camera', action: 'write', granted: true },
        { id: 'role-perm3', resource: 'partner', action: 'read', granted: false },
      ];

      jest.spyOn(service as any, 'findRolePermissions').mockResolvedValue(mockPermissions);

      const result = await service.getRolePermissions(roleId);

      expect(result).toEqual(mockPermissions);
      expect(result.length).toBe(3);
    });

    it('should return empty array for role with no permissions', async () => {
      const roleId = 'role123';

      jest.spyOn(service as any, 'findRolePermissions').mockResolvedValue([]);

      const result = await service.getRolePermissions(roleId);

      expect(result).toEqual([]);
    });
  });

  describe('getPermissionStatistics', () => {
    it('should return permission statistics', async () => {
      const mockStats = {
        totalPermissions: 1000,
        grantedPermissions: 800,
        revokedPermissions: 200,
        totalUsers: 100,
        totalRoles: 10,
        topResources: [
          { resource: 'camera', count: 300 },
          { resource: 'partner', count: 250 },
        ],
        topActions: [
          { action: 'read', count: 500 },
          { action: 'write', count: 300 },
        ],
      };

      jest.spyOn(service as any, 'calculatePermissionStats').mockResolvedValue(mockStats);

      const result = await service.getPermissionStatistics();

      expect(result).toEqual(mockStats);
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'read';

      jest.spyOn(service as any, 'findUserPermission').mockRejectedValue(new Error('Database connection failed'));

      await expect(service.checkPermission(userId, resource, action)).rejects.toThrow('Database connection failed');
    });

    it('should handle permission service errors gracefully', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'write';
      const grantedBy = 'admin123';

      jest.spyOn(service as any, 'createPermission').mockRejectedValue(new Error('Permission service error'));

      await expect(service.grantPermission(userId, resource, action, grantedBy)).rejects.toThrow('Permission service error');
    });
  });

  describe('Performance', () => {
    it('should handle concurrent permission checks', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'read';

      const mockPermission = {
        userId,
        resource,
        action,
        granted: true,
        grantedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserPermission').mockResolvedValue(mockPermission);

      const operations = Array.from({ length: 100 }, () => service.checkPermission(userId, resource, action));

      const results = await Promise.all(operations);

      expect(results).toHaveLength(100);
      results.forEach(result => {
        expect(result).toBe(true);
      });
    });

    it('should handle high volume permission operations', async () => {
      const userId = 'user123';
      const resource = 'camera';
      const action = 'read';

      const mockPermission = {
        userId,
        resource,
        action,
        granted: true,
        grantedAt: new Date(),
      };

      jest.spyOn(service as any, 'findUserPermission').mockResolvedValue(mockPermission);

      const start = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        await service.checkPermission(userId, resource, action);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});
