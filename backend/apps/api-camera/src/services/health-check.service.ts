import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { HealthCheck } from '@libs/entities/camera-service';
import {
  CreateHealthCheckDto,
  UpdateHealthCheckDto,
  ListHealthChecksDto,
} from '../dto/health-check.dto';

@Injectable()
export class HealthCheckService {
  private readonly logger = new Logger(HealthCheckService.name);

  constructor(
    @InjectRepository(HealthCheck)
    private readonly healthCheckRepository: Repository<HealthCheck>,
  ) {}

  async create(createHealthCheckDto: CreateHealthCheckDto): Promise<HealthCheck> {
    this.logger.debug(`Creating health check for device: ${createHealthCheckDto.device_id}`);

    const healthCheck = this.healthCheckRepository.create(createHealthCheckDto);
    const savedHealthCheck = await this.healthCheckRepository.save(healthCheck);

    this.logger.log(`Created health check: ${savedHealthCheck.id}`);
    return savedHealthCheck;
  }

  async findOne(id: string): Promise<HealthCheck> {
    this.logger.debug(`Finding health check: ${id}`);

    const healthCheck = await this.healthCheckRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['device'],
    });

    if (!healthCheck) {
      throw new NotFoundException(`Health check with ID ${id} not found`);
    }

    return healthCheck;
  }

  async findAll(listHealthChecksDto: ListHealthChecksDto): Promise<HealthCheck[]> {
    this.logger.debug(`Finding health checks for device: ${listHealthChecksDto.device_id}`);

    const options: FindManyOptions<HealthCheck> = {
      where: {
        deviceId: listHealthChecksDto.device_id,
        deletedAt: null,
      },
      relations: ['device'],
      skip: (listHealthChecksDto.page - 1) * listHealthChecksDto.pageSize,
      take: listHealthChecksDto.pageSize,
      order: { checkedAt: 'DESC' },
    };

    return this.healthCheckRepository.find(options);
  }

  async findByDevice(deviceId: string, limit: number = 100): Promise<HealthCheck[]> {
    this.logger.debug(`Finding health checks for device: ${deviceId}`);

    return this.healthCheckRepository.find({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { checkedAt: 'DESC' },
      take: limit,
    });
  }

  async getLatestHealthCheck(deviceId: string): Promise<HealthCheck | null> {
    this.logger.debug(`Finding latest health check for device: ${deviceId}`);

    return this.healthCheckRepository.findOne({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { checkedAt: 'DESC' },
    });
  }

  async getLatestByDevice(deviceId: string): Promise<HealthCheck | null> {
    this.logger.debug(`Finding latest health check for device: ${deviceId}`);

    return this.healthCheckRepository.findOne({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { checkedAt: 'DESC' },
    });
  }

  async update(id: string, updateHealthCheckDto: UpdateHealthCheckDto): Promise<HealthCheck> {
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
    healthCheck.deletedAt = new Date();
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
  ): Promise<HealthCheck> {
    this.logger.debug(`Recording health check for device: ${deviceId}`);

    const healthCheck = this.healthCheckRepository.create({
      deviceId: deviceId,
      checkedAt: new Date(),
      reachable,
      rttMs: rtt,
      temperatureC: temperature,
      sdHealth: sdHealth,
      lastAlarmCode: alarmCode,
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
        deviceId: deviceId,
        checkedAt: { $gte: since } as any,
        deletedAt: null,
      },
      order: { checkedAt: 'DESC' },
    });

    const total = healthChecks.length;
    const reachable = healthChecks.filter((hc) => hc.reachable).length;
    const unreachable = total - reachable;

    const rttValues = healthChecks.filter((hc) => hc.rttMs !== null).map((hc) => hc.rttMs);
    const avgRtt =
      rttValues.length > 0 ? rttValues.reduce((a, b) => a + b, 0) / rttValues.length : 0;

    const tempValues = healthChecks
      .filter((hc) => hc.temperatureC !== null)
      .map((hc) => hc.temperatureC);
    const avgTemperature =
      tempValues.length > 0 ? tempValues.reduce((a, b) => a + b, 0) / tempValues.length : 0;

    const lastCheck = healthChecks.length > 0 ? healthChecks[0].checkedAt : null;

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
