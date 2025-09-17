import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { AuditLogEntity } from '@libs/entities/camera-service';
import { GetCameraAuditLogDto, ListCameraAuditLogsDto } from '../dto/audit-log.dto';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditLogRepository: Repository<AuditLogEntity>,
  ) {}

  async findOne(id: number): Promise<AuditLogEntity> {
    this.logger.debug(`Finding audit log: ${id}`);

    const auditLog = await this.auditLogRepository.findOne({
      where: { id, deleted_at: null },
    });

    if (!auditLog) {
      throw new NotFoundException(`Audit log with ID ${id} not found`);
    }

    return auditLog;
  }

  async findAll(listCameraAuditLogsDto: ListCameraAuditLogsDto): Promise<AuditLogEntity[]> {
    this.logger.debug(`Finding audit logs with filters:`, listCameraAuditLogsDto);

    const options: FindManyOptions<AuditLogEntity> = {
      where: { deleted_at: null },
      skip: (listCameraAuditLogsDto.page - 1) * listCameraAuditLogsDto.pageSize,
      take: listCameraAuditLogsDto.pageSize,
      order: { created_at: 'DESC' },
    };

    // 필터 조건 추가
    if (listCameraAuditLogsDto.actor_type) {
      options.where = { ...options.where, actor_type: listCameraAuditLogsDto.actor_type };
    }
    if (listCameraAuditLogsDto.actor_id) {
      options.where = { ...options.where, actor_id: listCameraAuditLogsDto.actor_id };
    }
    if (listCameraAuditLogsDto.action) {
      options.where = { ...options.where, action: listCameraAuditLogsDto.action };
    }
    if (listCameraAuditLogsDto.target_type) {
      options.where = { ...options.where, target_type: listCameraAuditLogsDto.target_type };
    }
    if (listCameraAuditLogsDto.target_id) {
      options.where = { ...options.where, target_id: listCameraAuditLogsDto.target_id };
    }

    return this.auditLogRepository.find(options);
  }

  async findByTarget(
    targetType: string,
    targetId: string,
    limit: number = 100,
  ): Promise<AuditLogEntity[]> {
    this.logger.debug(`Finding audit logs for target: ${targetType}:${targetId}`);

    return this.auditLogRepository.find({
      where: {
        target_type: targetType,
        target_id: targetId,
        deleted_at: null,
      },
      order: { created_at: 'DESC' },
      take: limit,
    });
  }

  async findByActor(
    actorType: string,
    actorId: string,
    limit: number = 100,
  ): Promise<AuditLogEntity[]> {
    this.logger.debug(`Finding audit logs for actor: ${actorType}:${actorId}`);

    return this.auditLogRepository.find({
      where: {
        actor_type: actorType,
        actor_id: actorId,
        deleted_at: null,
      },
      order: { created_at: 'DESC' },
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
  ): Promise<AuditLogEntity> {
    this.logger.debug(`Recording audit log: ${action} by ${actorType}:${actorId}`);

    const auditLog = this.auditLogRepository.create({
      actor_type: actorType,
      actor_id: actorId,
      action,
      target_type: targetType,
      target_id: targetId,
      meta,
    });

    const savedAuditLog = await this.auditLogRepository.save(auditLog);

    this.logger.log(`Recorded audit log: ${savedAuditLog.id}`);
    return savedAuditLog;
  }

  async getAuditTrail(targetType: string, targetId: string): Promise<AuditLogEntity[]> {
    this.logger.debug(`Getting audit trail for: ${targetType}:${targetId}`);

    return this.auditLogRepository.find({
      where: {
        target_type: targetType,
        target_id: targetId,
        deleted_at: null,
      },
      order: { created_at: 'ASC' },
    });
  }

  async getRecentActivity(limit: number = 50): Promise<AuditLogEntity[]> {
    this.logger.debug(`Getting recent audit activity`);

    return this.auditLogRepository.find({
      where: { deleted_at: null },
      order: { created_at: 'DESC' },
      take: limit,
    });
  }

  async getActivityByDateRange(startDate: Date, endDate: Date): Promise<AuditLogEntity[]> {
    this.logger.debug(`Getting audit activity from ${startDate} to ${endDate}`);

    return this.auditLogRepository.find({
      where: {
        created_at: { $gte: startDate, $lte: endDate } as any,
        deleted_at: null,
      },
      order: { created_at: 'DESC' },
    });
  }
}
