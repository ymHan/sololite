import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { AuditLog } from '@libs/entities/admin-service';
import {
  CreateAuditLogDto,
  ListAuditLogsDto,
} from '../dto/audit-log.dto';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async create(createAuditLogDto: CreateAuditLogDto): Promise<AuditLog> {
    this.logger.debug(`Creating audit log for action: ${createAuditLogDto.action}`);

    const auditLog = this.auditLogRepository.create(createAuditLogDto);
    const savedAuditLog = await this.auditLogRepository.save(auditLog);

    this.logger.log(`Created audit log: ${savedAuditLog.id}`);
    return savedAuditLog;
  }

  async findAll(listAuditLogsDto: ListAuditLogsDto): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs with filters: ${JSON.stringify(listAuditLogsDto)}`);

    const whereConditions: any = {
      ...(listAuditLogsDto.actorAdminId && { actorAdminId: listAuditLogsDto.actorAdminId }),
      ...(listAuditLogsDto.action && { action: listAuditLogsDto.action }),
      ...(listAuditLogsDto.resourceType && { resourceType: listAuditLogsDto.resourceType }),
      ...(listAuditLogsDto.resourceId && { resourceId: listAuditLogsDto.resourceId }),
    };

    // 날짜 범위 필터
    if (listAuditLogsDto.fromDate || listAuditLogsDto.toDate) {
      whereConditions.createdAt = {};
      
      if (listAuditLogsDto.fromDate) {
        whereConditions.createdAt.$gte = new Date(listAuditLogsDto.fromDate);
      }
      
      if (listAuditLogsDto.toDate) {
        whereConditions.createdAt.$lte = new Date(listAuditLogsDto.toDate);
      }
    }

    const options: FindManyOptions<AuditLog> = {
      where: whereConditions,
      relations: ['actorAdmin'],
      skip: (listAuditLogsDto.page - 1) * listAuditLogsDto.pageSize,
      take: listAuditLogsDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.auditLogRepository.find(options);
  }

  async findByResource(resourceType: string, resourceId: string): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs for resource: ${resourceType}/${resourceId}`);

    return this.auditLogRepository.find({
      where: {
        resourceType,
        resourceId,
      },
      relations: ['actorAdmin'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByActor(actorAdminId: string, days: number = 30): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs for actor: ${actorAdminId} in last ${days} days`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.auditLogRepository.find({
      where: {
        actorAdminId,
        createdAt: { $gte: cutoffDate } as any,
      },
      relations: ['actorAdmin'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByAction(action: string, days: number = 30): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs for action: ${action} in last ${days} days`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.auditLogRepository.find({
      where: {
        action,
        createdAt: { $gte: cutoffDate } as any,
      },
      relations: ['actorAdmin'],
      order: { createdAt: 'DESC' },
    });
  }

  async logAction(
    actorAdminId: string,
    action: string,
    resourceType: string,
    resourceId?: string,
    description?: string,
    oldValue?: any,
    newValue?: any,
    metadata?: any,
  ): Promise<AuditLog> {
    this.logger.debug(`Logging action: ${action} by admin: ${actorAdminId}`);

    const auditLogDto: CreateAuditLogDto = {
      actorAdminId,
      action,
      resourceType,
      resourceId,
      description,
      oldValue,
      newValue,
      metadata,
    };

    return this.create(auditLogDto);
  }

  async logAdminCreation(actorAdminId: string, newAdminId: string, adminEmail: string): Promise<AuditLog> {
    return this.logAction(
      actorAdminId,
      'create_admin',
      'admin',
      newAdminId,
      `Created new admin: ${adminEmail}`,
      null,
      { email: adminEmail },
    );
  }

  async logAdminUpdate(
    actorAdminId: string,
    adminId: string,
    adminEmail: string,
    oldValue: any,
    newValue: any,
  ): Promise<AuditLog> {
    return this.logAction(
      actorAdminId,
      'update_admin',
      'admin',
      adminId,
      `Updated admin: ${adminEmail}`,
      oldValue,
      newValue,
    );
  }

  async logAdminDeletion(actorAdminId: string, adminId: string, adminEmail: string): Promise<AuditLog> {
    return this.logAction(
      actorAdminId,
      'delete_admin',
      'admin',
      adminId,
      `Deleted admin: ${adminEmail}`,
      { email: adminEmail },
      null,
    );
  }

  async logRoleAssignment(actorAdminId: string, adminId: string, roleId: string, roleName: string): Promise<AuditLog> {
    return this.logAction(
      actorAdminId,
      'assign_role',
      'admin_role',
      `${adminId}-${roleId}`,
      `Assigned role: ${roleName}`,
      null,
      { adminId, roleId, roleName },
    );
  }

  async logRoleUnassignment(actorAdminId: string, adminId: string, roleId: string, roleName: string): Promise<AuditLog> {
    return this.logAction(
      actorAdminId,
      'unassign_role',
      'admin_role',
      `${adminId}-${roleId}`,
      `Unassigned role: ${roleName}`,
      { adminId, roleId, roleName },
      null,
    );
  }

  async logPermissionAssignment(
    actorAdminId: string,
    roleId: string,
    permissionId: string,
    permissionName: string,
  ): Promise<AuditLog> {
    return this.logAction(
      actorAdminId,
      'assign_permission',
      'role_permission',
      `${roleId}-${permissionId}`,
      `Assigned permission: ${permissionName}`,
      null,
      { roleId, permissionId, permissionName },
    );
  }

  async logPermissionUnassignment(
    actorAdminId: string,
    roleId: string,
    permissionId: string,
    permissionName: string,
  ): Promise<AuditLog> {
    return this.logAction(
      actorAdminId,
      'unassign_permission',
      'role_permission',
      `${roleId}-${permissionId}`,
      `Unassigned permission: ${permissionName}`,
      { roleId, permissionId, permissionName },
      null,
    );
  }

  async getActivityMetrics(days: number = 30): Promise<{
    totalActions: number;
    uniqueActors: number;
    topActions: Array<{ action: string; count: number }>;
    topResourceTypes: Array<{ resourceType: string; count: number }>;
  }> {
    this.logger.debug(`Getting activity metrics for ${days} days`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const totalActions = await this.auditLogRepository.count({
      where: {
        createdAt: { $gte: cutoffDate } as any,
      },
    });

    // TODO: uniqueActors, topActions, topResourceTypes 계산 로직 구현
    const uniqueActors = 0;
    const topActions: Array<{ action: string; count: number }> = [];
    const topResourceTypes: Array<{ resourceType: string; count: number }> = [];

    return {
      totalActions,
      uniqueActors,
      topActions,
      topResourceTypes,
    };
  }

  async cleanupOldLogs(days: number = 365): Promise<number> {
    this.logger.debug(`Cleaning up audit logs older than ${days} days`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const oldLogs = await this.auditLogRepository.find({
      where: {
        createdAt: { $lt: cutoffDate } as any,
      },
    });

    let cleanedCount = 0;
    for (const log of oldLogs) {
      await this.auditLogRepository.remove(log);
      cleanedCount++;
    }

    this.logger.log(`Cleaned up ${cleanedCount} old audit logs`);
    return cleanedCount;
  }
}
