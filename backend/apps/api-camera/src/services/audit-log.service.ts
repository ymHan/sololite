import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { AuditLog } from '@libs/entities/camera-service';
import { GetCameraAuditLogDto, ListCameraAuditLogsDto } from '../dto/audit-log.dto';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async findOne(id: number): Promise<AuditLog> {
    this.logger.debug(`Finding audit log: ${id}`);

    const auditLog = await this.auditLogRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!auditLog) {
      throw new NotFoundException(`Audit log with ID ${id} not found`);
    }

    return auditLog;
  }

  async findAll(listCameraAuditLogsDto: ListCameraAuditLogsDto): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs with filters:`, listCameraAuditLogsDto);

    const options: FindManyOptions<AuditLog> = {
      where: { deletedAt: null },
      skip: (listCameraAuditLogsDto.page - 1) * listCameraAuditLogsDto.pageSize,
      take: listCameraAuditLogsDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    // 필터 조건 추가
    if (listCameraAuditLogsDto.actor_type) {
      options.where = { ...options.where, actorType: listCameraAuditLogsDto.actor_type };
    }
    if (listCameraAuditLogsDto.actor_id) {
      options.where = { ...options.where, actorId: listCameraAuditLogsDto.actor_id };
    }
    if (listCameraAuditLogsDto.action) {
      options.where = { ...options.where, action: listCameraAuditLogsDto.action };
    }
    if (listCameraAuditLogsDto.target_type) {
      options.where = { ...options.where, targetType: listCameraAuditLogsDto.target_type };
    }
    if (listCameraAuditLogsDto.target_id) {
      options.where = { ...options.where, targetId: listCameraAuditLogsDto.target_id };
    }

    return this.auditLogRepository.find(options);
  }

  async findByTarget(
    targetType: string,
    targetId: string,
    limit: number = 100,
  ): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs for target: ${targetType}:${targetId}`);

    return this.auditLogRepository.find({
      where: {
        targetType: targetType,
        targetId: targetId,
        deletedAt: null,
      },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findByActor(
    actorType: string,
    actorId: string,
    limit: number = 100,
  ): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs for actor: ${actorType}:${actorId}`);

    return this.auditLogRepository.find({
      where: {
        actorType: actorType,
        actorId: actorId,
        deletedAt: null,
      },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async recordAuditLog(
    actorType: string,
    actorId: string,
    action: string,
    targetType?: string,
    targetId?: string,
    meta?: Record<string, any>,
  ): Promise<AuditLog> {
    this.logger.debug(`Recording audit log: ${action} by ${actorType}:${actorId}`);

    const auditLog = this.auditLogRepository.create({
      actorType: actorType,
      actorId: actorId,
      action,
      targetType: targetType,
      targetId: targetId,
      meta,
    });

    const savedAuditLog = await this.auditLogRepository.save(auditLog);

    this.logger.log(`Recorded audit log: ${savedAuditLog.id}`);
    return savedAuditLog;
  }

  async getAuditTrail(targetType: string, targetId: string): Promise<AuditLog[]> {
    this.logger.debug(`Getting audit trail for: ${targetType}:${targetId}`);

    return this.auditLogRepository.find({
      where: {
        targetType: targetType,
        targetId: targetId,
        deletedAt: null,
      },
      order: { createdAt: 'ASC' },
    });
  }

  async getRecentActivity(limit: number = 50): Promise<AuditLog[]> {
    this.logger.debug(`Getting recent audit activity`);

    return this.auditLogRepository.find({
      where: { deletedAt: null },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getActivityByDateRange(startDate: Date, endDate: Date): Promise<AuditLog[]> {
    this.logger.debug(`Getting audit activity from ${startDate} to ${endDate}`);

    return this.auditLogRepository.find({
      where: {
        createdAt: { $gte: startDate, $lte: endDate } as any,
        deletedAt: null,
      },
      order: { createdAt: 'DESC' },
    });
  }

  async create(auditLogData: any): Promise<AuditLog> {
    this.logger.debug(`Creating audit log:`, auditLogData);

    const auditLog = this.auditLogRepository.create(auditLogData);
    const savedAuditLog = await this.auditLogRepository.save(auditLog);

    this.logger.log(`Created audit log: ${Array.isArray(savedAuditLog) ? savedAuditLog[0]?.id : (savedAuditLog as AuditLog).id}`);
    return Array.isArray(savedAuditLog) ? savedAuditLog[0] : (savedAuditLog as AuditLog);
  }

  async findByDevice(deviceId: string, action?: string): Promise<AuditLog[]> {
    this.logger.debug(`Finding audit logs for device: ${deviceId}`);

    const where: any = {
      targetId: deviceId,
      targetType: 'device',
      deletedAt: null,
    };

    if (action) {
      where.action = action;
    }

    return this.auditLogRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findRecent(limit: number = 10): Promise<AuditLog[]> {
    this.logger.debug(`Finding recent audit logs (limit: ${limit})`);

    return this.auditLogRepository.find({
      where: { deletedAt: null },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
