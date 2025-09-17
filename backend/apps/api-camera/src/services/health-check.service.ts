import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { HealthCheckEntity } from '@libs/entities/camera-service';
import {
  CreateHealthCheckDto,
  UpdateHealthCheckDto,
  ListHealthChecksDto,
} from '../dto/health-check.dto';

@Injectable()
export class HealthCheckService {
  private readonly logger = new Logger(HealthCheckService.name);

  constructor(
    @InjectRepository(HealthCheckEntity)
    private readonly healthCheckRepository: Repository<HealthCheckEntity>,
  ) {}

  async create(createHealthCheckDto: CreateHealthCheckDto): Promise<HealthCheckEntity> {
    this.logger.debug(`Creating health check for device: ${createHealthCheckDto.device_id}`);

    const healthCheck = this.healthCheckRepository.create(createHealthCheckDto);
    const savedHealthCheck = await this.healthCheckRepository.save(healthCheck);

    this.logger.log(`Created health check: ${savedHealthCheck.id}`);
    return savedHealthCheck;
  }

  async findOne(id: string): Promise<HealthCheckEntity> {
    this.logger.debug(`Finding health check: ${id}`);

    const healthCheck = await this.healthCheckRepository.findOne({
      where: { id, deleted_at: null },
      relations: ['device'],
    });

    if (!healthCheck) {
      throw new NotFoundException(`Health check with ID ${id} not found`);
    }

    return healthCheck;
  }

  async findAll(listHealthChecksDto: ListHealthChecksDto): Promise<HealthCheckEntity[]> {
    this.logger.debug(`Finding health checks for device: ${listHealthChecksDto.device_id}`);

    const options: FindManyOptions<HealthCheckEntity> = {
      where: {
        device_id: listHealthChecksDto.device_id,
        deleted_at: null,
      },
      relations: ['device'],
      skip: (listHealthChecksDto.page - 1) * listHealthChecksDto.pageSize,
      take: listHealthChecksDto.pageSize,
      order: { checked_at: 'DESC' },
    };

    return this.healthCheckRepository.find(options);
  }

  async findByDevice(deviceId: string, limit: number = 100): Promise<HealthCheckEntity[]> {
    this.logger.debug(`Finding health checks for device: ${deviceId}`);

    return this.healthCheckRepository.find({
      where: { device_id: deviceId, deleted_at: null },
      relations: ['device'],
      order: { checked_at: 'DESC' },
      take: limit,
    });
  }

  async getLatestHealthCheck(deviceId: string): Promise<HealthCheckEntity | null> {
    this.logger.debug(`Finding latest health check for device: ${deviceId}`);

    return this.healthCheckRepository.findOne({
      where: { device_id: deviceId, deleted_at: null },
      relations: ['device'],
      order: { checked_at: 'DESC' },
    });
  }

  async update(id: string, updateHealthCheckDto: UpdateHealthCheckDto): Promise<HealthCheckEntity> {
    this.logger.debug(`Updating health check: ${id}`);

    const healthCheck = await this.findOne(id);

    Object.assign(healthCheck, updateHealthCheckDto);
    const updatedHealthCheck = await this.healthCheckRepository.save(healthCheck);

    this.logger.log(`Updated health check: ${id}`);
    return updatedHealthCheck;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting health check: ${id}`);

    const healthCheck = await this.findOne(id);
    healthCheck.deleted_at = new Date();
    await this.healthCheckRepository.save(healthCheck);

    this.logger.log(`Soft deleted health check: ${id}`);
  }

  async recordHealthCheck(
    deviceId: string,
    reachable: boolean,
    rtt?: number,
    temperature?: number,
    sdHealth?: string,
    alarmCode?: string,
    extra?: Record<string, any>,
  ): Promise<HealthCheckEntity> {
    this.logger.debug(`Recording health check for device: ${deviceId}`);

    const healthCheck = this.healthCheckRepository.create({
      device_id: deviceId,
      checked_at: new Date(),
      reachable,
      rtt_ms: rtt,
      temperature_c: temperature,
      sd_health: sdHealth,
      last_alarm_code: alarmCode,
      extra,
    });

    const savedHealthCheck = await this.healthCheckRepository.save(healthCheck);

    this.logger.log(`Recorded health check for device: ${deviceId}, reachable: ${reachable}`);
    return savedHealthCheck;
  }

  async getHealthStats(
    deviceId: string,
    hours: number = 24,
  ): Promise<{
    total: number;
    reachable: number;
    unreachable: number;
    avgRtt: number;
    avgTemperature: number;
    lastCheck: Date | null;
  }> {
    this.logger.debug(`Getting health stats for device: ${deviceId} (${hours}h)`);

    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const healthChecks = await this.healthCheckRepository.find({
      where: {
        device_id: deviceId,
        checked_at: { $gte: since } as any,
        deleted_at: null,
      },
      order: { checked_at: 'DESC' },
    });

    const total = healthChecks.length;
    const reachable = healthChecks.filter((hc) => hc.reachable).length;
    const unreachable = total - reachable;

    const rttValues = healthChecks.filter((hc) => hc.rtt_ms !== null).map((hc) => hc.rtt_ms);
    const avgRtt =
      rttValues.length > 0 ? rttValues.reduce((a, b) => a + b, 0) / rttValues.length : 0;

    const tempValues = healthChecks
      .filter((hc) => hc.temperature_c !== null)
      .map((hc) => hc.temperature_c);
    const avgTemperature =
      tempValues.length > 0 ? tempValues.reduce((a, b) => a + b, 0) / tempValues.length : 0;

    const lastCheck = healthChecks.length > 0 ? healthChecks[0].checked_at : null;

    return {
      total,
      reachable,
      unreachable,
      avgRtt,
      avgTemperature,
      lastCheck,
    };
  }
}
