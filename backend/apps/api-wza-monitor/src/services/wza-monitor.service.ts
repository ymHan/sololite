import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  WowzaServer,
  Stream,
  Metric,
  Alert,
  ServerHealth,
  StreamHealth,
  MonitoringConfig,
  ServerStatus,
  StreamStatus,
  MetricType,
  AlertLevel,
} from '@libs/entities/wza-monitor-service';

@Injectable()
export class WzaMonitorService {
  private readonly logger = new Logger(WzaMonitorService.name);

  constructor(
    // WowzaServer repositories
    @InjectRepository(WowzaServer, 'write')
    private readonly wowzaServerRepository: Repository<WowzaServer>,
    @InjectRepository(WowzaServer, 'read')
    private readonly wowzaServerReadRepository: Repository<WowzaServer>,

    // Stream repositories
    @InjectRepository(Stream, 'write')
    private readonly streamRepository: Repository<Stream>,
    @InjectRepository(Stream, 'read')
    private readonly streamReadRepository: Repository<Stream>,

    // Metric repositories
    @InjectRepository(Metric, 'write')
    private readonly metricRepository: Repository<Metric>,
    @InjectRepository(Metric, 'read')
    private readonly metricReadRepository: Repository<Metric>,

    // Alert repositories
    @InjectRepository(Alert, 'write')
    private readonly alertRepository: Repository<Alert>,
    @InjectRepository(Alert, 'read')
    private readonly alertReadRepository: Repository<Alert>,

    // ServerHealth repositories
    @InjectRepository(ServerHealth, 'write')
    private readonly serverHealthRepository: Repository<ServerHealth>,
    @InjectRepository(ServerHealth, 'read')
    private readonly serverHealthReadRepository: Repository<ServerHealth>,

    // StreamHealth repositories
    @InjectRepository(StreamHealth, 'write')
    private readonly streamHealthRepository: Repository<StreamHealth>,
    @InjectRepository(StreamHealth, 'read')
    private readonly streamHealthReadRepository: Repository<StreamHealth>,

    // MonitoringConfig repositories
    @InjectRepository(MonitoringConfig, 'write')
    private readonly monitoringConfigRepository: Repository<MonitoringConfig>,
    @InjectRepository(MonitoringConfig, 'read')
    private readonly monitoringConfigReadRepository: Repository<MonitoringConfig>,
  ) {}

  // =====================================================================
  // WowzaServer Management
  // =====================================================================

  async createServer(data: Partial<WowzaServer>): Promise<WowzaServer> {
    const server = this.wowzaServerRepository.create(data);
    return await this.wowzaServerRepository.save(server);
  }

  async getServer(id: string): Promise<WowzaServer> {
    const server = await this.wowzaServerReadRepository.findOne({
      where: { id },
      relations: ['streams', 'healthRecords', 'metrics', 'alerts', 'configs'],
    });

    if (!server) {
      throw new NotFoundException(`WowzaServer with ID '${id}' not found`);
    }

    return server;
  }

  async listServers(
    page: number = 1,
    limit: number = 10,
    search?: string,
    status?: ServerStatus,
  ): Promise<{ servers: WowzaServer[]; total: number }> {
    const queryBuilder = this.wowzaServerReadRepository.createQueryBuilder('server');

    if (search) {
      queryBuilder.where(
        '(server.name ILIKE :search OR server.host ILIKE :search OR server.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) {
      queryBuilder.andWhere('server.status = :status', { status });
    }

    queryBuilder
      .orderBy('server.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [servers, total] = await queryBuilder.getManyAndCount();
    return { servers, total };
  }

  async updateServer(id: string, data: Partial<WowzaServer>): Promise<WowzaServer> {
    await this.wowzaServerRepository.update(id, data);
    return await this.getServer(id);
  }

  async deleteServer(id: string): Promise<void> {
    const result = await this.wowzaServerRepository.softDelete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`WowzaServer with ID '${id}' not found`);
    }
  }

  // =====================================================================
  // Stream Management
  // =====================================================================

  async createStream(data: Partial<Stream>): Promise<Stream> {
    const stream = this.streamRepository.create(data);
    return await this.streamRepository.save(stream);
  }

  async getStream(id: string): Promise<Stream> {
    const stream = await this.streamReadRepository.findOne({
      where: { id },
      relations: ['server', 'healthRecords', 'metrics', 'alerts'],
    });

    if (!stream) {
      throw new NotFoundException(`Stream with ID '${id}' not found`);
    }

    return stream;
  }

  async listStreams(
    page: number = 1,
    limit: number = 10,
    search?: string,
    serverId?: string,
    status?: StreamStatus,
  ): Promise<{ streams: Stream[]; total: number }> {
    const queryBuilder = this.streamReadRepository.createQueryBuilder('stream');

    if (search) {
      queryBuilder.where(
        '(stream.name ILIKE :search OR stream.applicationName ILIKE :search OR stream.streamName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (serverId) {
      queryBuilder.andWhere('stream.serverId = :serverId', { serverId });
    }

    if (status) {
      queryBuilder.andWhere('stream.status = :status', { status });
    }

    queryBuilder
      .leftJoinAndSelect('stream.server', 'server')
      .orderBy('stream.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [streams, total] = await queryBuilder.getManyAndCount();
    return { streams, total };
  }

  async updateStream(id: string, data: Partial<Stream>): Promise<Stream> {
    await this.streamRepository.update(id, data);
    return await this.getStream(id);
  }

  async deleteStream(id: string): Promise<void> {
    const result = await this.streamRepository.softDelete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Stream with ID '${id}' not found`);
    }
  }

  // =====================================================================
  // Health Monitoring
  // =====================================================================

  async createServerHealth(data: Partial<ServerHealth>): Promise<ServerHealth> {
    const health = this.serverHealthRepository.create(data);
    return await this.serverHealthRepository.save(health);
  }

  async getServerHealth(serverId: string): Promise<ServerHealth> {
    const health = await this.serverHealthReadRepository.findOne({
      where: { serverId },
      order: { lastCheck: 'DESC' },
      relations: ['server'],
    });

    if (!health) {
      throw new NotFoundException(`ServerHealth for server '${serverId}' not found`);
    }

    return health;
  }

  async listServerHealth(
    page: number = 1,
    limit: number = 10,
    serverId?: string,
  ): Promise<{ healthRecords: ServerHealth[]; total: number }> {
    const queryBuilder = this.serverHealthReadRepository.createQueryBuilder('health');

    if (serverId) {
      queryBuilder.where('health.serverId = :serverId', { serverId });
    }

    queryBuilder
      .leftJoinAndSelect('health.server', 'server')
      .orderBy('health.lastCheck', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [healthRecords, total] = await queryBuilder.getManyAndCount();
    return { healthRecords, total };
  }

  async createStreamHealth(data: Partial<StreamHealth>): Promise<StreamHealth> {
    const health = this.streamHealthRepository.create(data);
    return await this.streamHealthRepository.save(health);
  }

  async getStreamHealth(streamId: string): Promise<StreamHealth> {
    const health = await this.streamHealthReadRepository.findOne({
      where: { streamId },
      order: { lastCheck: 'DESC' },
      relations: ['stream'],
    });

    if (!health) {
      throw new NotFoundException(`StreamHealth for stream '${streamId}' not found`);
    }

    return health;
  }

  async listStreamHealth(
    page: number = 1,
    limit: number = 10,
    streamId?: string,
  ): Promise<{ healthRecords: StreamHealth[]; total: number }> {
    const queryBuilder = this.streamHealthReadRepository.createQueryBuilder('health');

    if (streamId) {
      queryBuilder.where('health.streamId = :streamId', { streamId });
    }

    queryBuilder
      .leftJoinAndSelect('health.stream', 'stream')
      .orderBy('health.lastCheck', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [healthRecords, total] = await queryBuilder.getManyAndCount();
    return { healthRecords, total };
  }

  // =====================================================================
  // Metrics Management
  // =====================================================================

  async createMetric(data: Partial<Metric>): Promise<Metric> {
    const metric = this.metricRepository.create(data);
    return await this.metricRepository.save(metric);
  }

  async getMetrics(
    serverId?: string,
    streamId?: string,
    type?: MetricType,
    startTime?: Date,
    endTime?: Date,
    limit: number = 100,
  ): Promise<Metric[]> {
    const queryBuilder = this.metricReadRepository.createQueryBuilder('metric');

    if (serverId) {
      queryBuilder.where('metric.serverId = :serverId', { serverId });
    }

    if (streamId) {
      queryBuilder.andWhere('metric.streamId = :streamId', { streamId });
    }

    if (type) {
      queryBuilder.andWhere('metric.type = :type', { type });
    }

    if (startTime) {
      queryBuilder.andWhere('metric.timestamp >= :startTime', { startTime });
    }

    if (endTime) {
      queryBuilder.andWhere('metric.timestamp <= :endTime', { endTime });
    }

    queryBuilder
      .leftJoinAndSelect('metric.server', 'server')
      .leftJoinAndSelect('metric.stream', 'stream')
      .orderBy('metric.timestamp', 'DESC')
      .take(limit);

    return await queryBuilder.getMany();
  }

  // =====================================================================
  // Alerts Management
  // =====================================================================

  async createAlert(data: Partial<Alert>): Promise<Alert> {
    const alert = this.alertRepository.create(data);
    return await this.alertRepository.save(alert);
  }

  async listAlerts(
    page: number = 1,
    limit: number = 10,
    serverId?: string,
    streamId?: string,
    level?: AlertLevel,
    isResolved?: boolean,
  ): Promise<{ alerts: Alert[]; total: number }> {
    const queryBuilder = this.alertReadRepository.createQueryBuilder('alert');

    if (serverId) {
      queryBuilder.where('alert.serverId = :serverId', { serverId });
    }

    if (streamId) {
      queryBuilder.andWhere('alert.streamId = :streamId', { streamId });
    }

    if (level) {
      queryBuilder.andWhere('alert.level = :level', { level });
    }

    if (isResolved !== undefined) {
      queryBuilder.andWhere('alert.isResolved = :isResolved', { isResolved });
    }

    queryBuilder
      .leftJoinAndSelect('alert.server', 'server')
      .leftJoinAndSelect('alert.stream', 'stream')
      .orderBy('alert.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [alerts, total] = await queryBuilder.getManyAndCount();
    return { alerts, total };
  }

  async resolveAlert(id: string): Promise<Alert> {
    await this.alertRepository.update(id, {
      isResolved: true,
      resolvedAt: new Date(),
    });

    const alert = await this.alertReadRepository.findOne({
      where: { id },
      relations: ['server', 'stream'],
    });

    if (!alert) {
      throw new NotFoundException(`Alert with ID '${id}' not found`);
    }

    return alert;
  }

  // =====================================================================
  // Monitoring Configuration
  // =====================================================================

  async getMonitoringConfig(serverId: string): Promise<MonitoringConfig> {
    const config = await this.monitoringConfigReadRepository.findOne({
      where: { serverId },
      relations: ['server'],
    });

    if (!config) {
      throw new NotFoundException(`MonitoringConfig for server '${serverId}' not found`);
    }

    return config;
  }

  async updateMonitoringConfig(
    serverId: string,
    data: Partial<MonitoringConfig>,
  ): Promise<MonitoringConfig> {
    const existingConfig = await this.monitoringConfigReadRepository.findOne({
      where: { serverId },
    });

    if (existingConfig) {
      await this.monitoringConfigRepository.update(existingConfig.id, data);
    } else {
      const config = this.monitoringConfigRepository.create({
        serverId,
        ...data,
      });
      await this.monitoringConfigRepository.save(config);
    }

    return await this.getMonitoringConfig(serverId);
  }
}
