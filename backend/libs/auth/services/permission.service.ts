import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { ReadWriteSplitService } from '@libs/saga';
import { Permission } from '@libs/entities/auth-service/permission.entity';
import { Role } from '@libs/entities/auth-service/role.entity';
import { User } from '@libs/entities/auth-service/user.entity';

/**
 * 권한 서비스 인터페이스
 * 
 * 권한 관련 비즈니스 로직을 정의하는 인터페이스입니다.
 */
export interface IPermissionService {
  getUserPermissions(userId: string): Promise<string[]>;
  checkUserPermission(userId: string, permission: string): Promise<boolean>;
  getUserRoles(userId: string): Promise<string[]>;
  checkUserRole(userId: string, role: string): Promise<boolean>;
  assignRoleToUser(userId: string, roleId: string): Promise<void>;
  removeRoleFromUser(userId: string, roleId: string): Promise<void>;
  getAllPermissions(): Promise<Permission[]>;
  getAllRoles(): Promise<Role[]>;
}

/**
 * 권한 서비스
 * 
 * 권한 관련 비즈니스 로직을 처리하는 서비스입니다.
 * 사용자 권한 확인, 역할 관리, 권한 할당 등의 기능을 제공합니다.
 * 
 * @Injectable PermissionService
 * @implements IPermissionService
 */
@Injectable()
export class PermissionService implements IPermissionService {
  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  /**
   * 사용자의 모든 권한을 조회합니다.
   * 
   * @param userId 사용자 ID
   * @returns 사용자 권한 목록
   */
  async getUserPermissions(userId: string): Promise<string[]> {
    try {
      if (!userId) {
        throw new BadRequestException('User ID is required');
      }

      const user = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(User, {
          where: { id: userId },
          relations: ['roles', 'roles.permissions'],
        });
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const permissions: string[] = [];
      
      // 사용자의 역할에서 권한 추출
      if (user.roles) {
        for (const role of user.roles) {
          if (role.permissions) {
            for (const permission of role.permissions) {
              permissions.push(permission.code);
            }
          }
        }
      }

      return [...new Set(permissions)]; // 중복 제거
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to get user permissions: ${error.message}`);
    }
  }

  /**
   * 사용자가 특정 권한을 가지고 있는지 확인합니다.
   * 
   * @param userId 사용자 ID
   * @param permission 확인할 권한
   * @returns 권한 보유 여부
   */
  async checkUserPermission(userId: string, permission: string): Promise<boolean> {
    try {
      if (!userId || !permission) {
        throw new BadRequestException('User ID and permission are required');
      }

      const userPermissions = await this.getUserPermissions(userId);
      return userPermissions.includes(permission);
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to check user permission: ${error.message}`);
    }
  }

  /**
   * 사용자의 모든 역할을 조회합니다.
   * 
   * @param userId 사용자 ID
   * @returns 사용자 역할 목록
   */
  async getUserRoles(userId: string): Promise<string[]> {
    try {
      if (!userId) {
        throw new BadRequestException('User ID is required');
      }

      const user = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(User, {
          where: { id: userId },
          relations: ['roles'],
        });
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const roles: string[] = [];
      
      if (user.roles) {
        for (const role of user.roles) {
          roles.push(role.code);
        }
      }

      return roles;
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to get user roles: ${error.message}`);
    }
  }

  /**
   * 사용자가 특정 역할을 가지고 있는지 확인합니다.
   * 
   * @param userId 사용자 ID
   * @param role 확인할 역할
   * @returns 역할 보유 여부
   */
  async checkUserRole(userId: string, role: string): Promise<boolean> {
    try {
      if (!userId || !role) {
        throw new BadRequestException('User ID and role are required');
      }

      const userRoles = await this.getUserRoles(userId);
      return userRoles.includes(role);
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to check user role: ${error.message}`);
    }
  }

  /**
   * 사용자에게 역할을 할당합니다.
   * 
   * @param userId 사용자 ID
   * @param roleId 역할 ID
   */
  async assignRoleToUser(userId: string, roleId: string): Promise<void> {
    try {
      if (!userId || !roleId) {
        throw new BadRequestException('User ID and role ID are required');
      }

      const user = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(User, {
          where: { id: userId },
          relations: ['roles'],
        });
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const role = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(Role, {
          where: { id: roleId },
        });
      });

      if (!role) {
        throw new NotFoundException('Role not found');
      }

      // 이미 역할이 할당되어 있는지 확인
      const hasRole = user.roles?.some(r => r.id === roleId);
      if (hasRole) {
        throw new BadRequestException('User already has this role');
      }

      // 역할 할당
      if (!user.roles) {
        user.roles = [];
      }
      user.roles.push(role);

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.save(User, user);
      });
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to assign role to user: ${error.message}`);
    }
  }

  /**
   * 사용자로부터 역할을 제거합니다.
   * 
   * @param userId 사용자 ID
   * @param roleId 역할 ID
   */
  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    try {
      if (!userId || !roleId) {
        throw new BadRequestException('User ID and role ID are required');
      }

      const user = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(User, {
          where: { id: userId },
          relations: ['roles'],
        });
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // 역할 제거
      if (user.roles) {
        user.roles = user.roles.filter(role => role.id !== roleId);
        await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.save(User, user);
      });
      }
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to remove role from user: ${error.message}`);
    }
  }

  /**
   * 모든 권한을 조회합니다.
   * 
   * @returns 권한 목록
   */
  async getAllPermissions(): Promise<Permission[]> {
    try {
      const permissions = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.find(Permission, {
          order: { code: 'ASC' },
        });
      });

      return permissions;
    } catch (error) {
      throw new Error(`Failed to get all permissions: ${error.message}`);
    }
  }

  /**
   * 모든 역할을 조회합니다.
   * 
   * @returns 역할 목록
   */
  async getAllRoles(): Promise<Role[]> {
    try {
      const roles = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.find(Role, {
          relations: ['permissions'],
          order: { code: 'ASC' },
        });
      });

      return roles;
    } catch (error) {
      throw new Error(`Failed to get all roles: ${error.message}`);
    }
  }

  /**
   * 권한이 존재하는지 확인합니다.
   * 
   * @param permissionCode 권한 코드
   * @returns 권한 존재 여부
   */
  async permissionExists(permissionCode: string): Promise<boolean> {
    try {
      if (!permissionCode) {
        return false;
      }

      const permission = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(Permission, {
          where: { code: permissionCode },
        });
      });

      return !!permission;
    } catch (error) {
      return false;
    }
  }

  /**
   * 역할이 존재하는지 확인합니다.
   * 
   * @param roleCode 역할 코드
   * @returns 역할 존재 여부
   */
  async roleExists(roleCode: string): Promise<boolean> {
    try {
      if (!roleCode) {
        return false;
      }

      const role = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(Role, {
          where: { code: roleCode },
        });
      });

      return !!role;
    } catch (error) {
      return false;
    }
  }
}
