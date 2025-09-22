import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { 
  AdminUserEntity, 
  SystemConfigEntity, 
  AdminAuditLogEntity 
} from '@libs/entities/admin-service';
import { hashPassword } from '@libs/shared';
import {
  CreateAdminUserDto,
  UpdateAdminUserDto,
  ListAdminUsersDto,
  CreateSystemConfigDto,
  UpdateSystemConfigDto,
  ListSystemConfigsDto,
  ListAuditLogsDto,
} from '../types/admin.types';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    // Admin Users
    @InjectRepository(AdminUserEntity, 'write')
    private userWriteRepository: Repository<AdminUserEntity>,
    @InjectRepository(AdminUserEntity, 'read')
    private userReadRepository: Repository<AdminUserEntity>,
    
    // System Configs
    @InjectRepository(SystemConfigEntity, 'write')
    private configWriteRepository: Repository<SystemConfigEntity>,
    @InjectRepository(SystemConfigEntity, 'read')
    private configReadRepository: Repository<SystemConfigEntity>,
    
    // Audit Logs
    @InjectRepository(AdminAuditLogEntity, 'write')
    private auditWriteRepository: Repository<AdminAuditLogEntity>,
    @InjectRepository(AdminAuditLogEntity, 'read')
    private auditReadRepository: Repository<AdminAuditLogEntity>,
  ) {}

  // Admin User Management
  async createAdminUser(dto: CreateAdminUserDto): Promise<AdminUserEntity> {
    this.logger.log(`Creating admin user: ${dto.username}`);

    // Check if username or email already exists
    const existingUser = await this.userReadRepository.findOne({
      where: [
        { username: dto.username },
        { email: dto.email }
      ]
    });

    if (existingUser) {
      throw new ConflictException('Username or email already exists');
    }

    const hashedPassword = await hashPassword(dto.password);

    const user = this.userWriteRepository.create({
      username: dto.username,
      email: dto.email,
      password: hashedPassword,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: dto.role,
      permissions: dto.permissions,
      createdBy: dto.createdBy,
    });

    const savedUser = await this.userWriteRepository.save(user);

    // Create audit log
    await this.createAuditLog({
      userId: dto.createdBy,
      username: 'system',
      action: 'CREATE_ADMIN_USER',
      resourceType: 'ADMIN_USER',
      resourceId: savedUser.id,
      newValues: JSON.stringify({ username: dto.username, email: dto.email, role: dto.role }),
      ipAddress: 'system',
      userAgent: 'admin-service',
      description: `Admin user ${dto.username} created`,
      isSuccess: true,
    });

    return savedUser;
  }

  async getAdminUser(id: string): Promise<AdminUserEntity> {
    this.logger.log(`Getting admin user with ID: ${id}`);
    
    const user = await this.userReadRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundException(`Admin user with ID ${id} not found`);
    }

    return user;
  }

  async listAdminUsers(dto: ListAdminUsersDto): Promise<{ users: AdminUserEntity[]; total: number }> {
    this.logger.log(`Listing admin users with query: ${JSON.stringify(dto)}`);
    
    const { page = 1, limit = 10, search, role, isActive } = dto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.userReadRepository
      .createQueryBuilder('user')
      .where('user.deletedAt IS NULL');

    if (search) {
      queryBuilder.andWhere(
        '(user.username ILIKE :search OR user.email ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    if (role) {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('user.isActive = :isActive', { isActive });
    }

    const [users, total] = await queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { users, total };
  }

  async updateAdminUser(id: string, dto: UpdateAdminUserDto): Promise<AdminUserEntity> {
    this.logger.log(`Updating admin user with ID: ${id}`);
    
    const user = await this.getAdminUser(id);
    const oldValues = JSON.stringify({
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isActive: user.isActive,
    });

    Object.assign(user, {
      ...dto,
      updatedAt: new Date(),
    });

    const updatedUser = await this.userWriteRepository.save(user);

    // Create audit log
    await this.createAuditLog({
      userId: 'system',
      username: 'system',
      action: 'UPDATE_ADMIN_USER',
      resourceType: 'ADMIN_USER',
      resourceId: updatedUser.id,
      oldValues,
      newValues: JSON.stringify(dto),
      ipAddress: 'system',
      userAgent: 'admin-service',
      description: `Admin user ${user.username} updated`,
      isSuccess: true,
    });

    return updatedUser;
  }

  async deleteAdminUser(id: string): Promise<void> {
    this.logger.log(`Deleting admin user with ID: ${id}`);
    
    const user = await this.getAdminUser(id);
    
    user.deletedAt = new Date();
    await this.userWriteRepository.save(user);

    // Create audit log
    await this.createAuditLog({
      userId: 'system',
      username: 'system',
      action: 'DELETE_ADMIN_USER',
      resourceType: 'ADMIN_USER',
      resourceId: user.id,
      oldValues: JSON.stringify({ username: user.username, email: user.email }),
      ipAddress: 'system',
      userAgent: 'admin-service',
      description: `Admin user ${user.username} deleted`,
      isSuccess: true,
    });
  }

  // System Config Management
  async createSystemConfig(dto: CreateSystemConfigDto): Promise<SystemConfigEntity> {
    this.logger.log(`Creating system config: ${dto.configKey}`);

    const config = this.configWriteRepository.create({
      configKey: dto.configKey,
      category: dto.category,
      configValue: dto.configValue,
      description: dto.description,
      valueType: dto.valueType || 'string',
      isEncrypted: dto.isEncrypted || false,
    });

    return await this.configWriteRepository.save(config);
  }

  async getSystemConfig(configKey: string): Promise<SystemConfigEntity> {
    this.logger.log(`Getting system config: ${configKey}`);
    
    const config = await this.configReadRepository.findOne({
      where: { configKey, isActive: true },
    });

    if (!config) {
      throw new NotFoundException(`System config ${configKey} not found`);
    }

    return config;
  }

  async listSystemConfigs(dto: ListSystemConfigsDto): Promise<{ configs: SystemConfigEntity[]; total: number }> {
    this.logger.log(`Listing system configs with query: ${JSON.stringify(dto)}`);
    
    const { page = 1, limit = 10, category, search } = dto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.configReadRepository
      .createQueryBuilder('config')
      .where('config.isActive = true');

    if (category) {
      queryBuilder.andWhere('config.category = :category', { category });
    }

    if (search) {
      queryBuilder.andWhere(
        '(config.configKey ILIKE :search OR config.description ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    const [configs, total] = await queryBuilder
      .orderBy('config.configKey', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { configs, total };
  }

  async updateSystemConfig(configKey: string, dto: UpdateSystemConfigDto): Promise<SystemConfigEntity> {
    this.logger.log(`Updating system config: ${configKey}`);
    
    const config = await this.getSystemConfig(configKey);

    Object.assign(config, {
      ...dto,
      version: config.version + 1,
      updatedAt: new Date(),
    });

    return await this.configWriteRepository.save(config);
  }

  // Audit Log Management
  async listAuditLogs(dto: ListAuditLogsDto): Promise<{ logs: AdminAuditLogEntity[]; total: number }> {
    this.logger.log(`Listing audit logs with query: ${JSON.stringify(dto)}`);
    
    const { page = 1, limit = 10, userId, action, resourceType, startDate, endDate } = dto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.auditReadRepository
      .createQueryBuilder('log');

    if (userId) {
      queryBuilder.andWhere('log.userId = :userId', { userId });
    }

    if (action) {
      queryBuilder.andWhere('log.action = :action', { action });
    }

    if (resourceType) {
      queryBuilder.andWhere('log.resourceType = :resourceType', { resourceType });
    }

    if (startDate) {
      queryBuilder.andWhere('log.createdAt >= :startDate', { startDate });
    }

    if (endDate) {
      queryBuilder.andWhere('log.createdAt <= :endDate', { endDate });
    }

    const [logs, total] = await queryBuilder
      .orderBy('log.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { logs, total };
  }

  private async createAuditLog(data: {
    userId: string;
    username: string;
    action: string;
    resourceType: string;
    resourceId: string;
    oldValues?: string;
    newValues?: string;
    ipAddress: string;
    userAgent: string;
    description?: string;
    isSuccess: boolean;
    errorMessage?: string;
  }): Promise<AdminAuditLogEntity> {
    const auditLog = this.auditWriteRepository.create({
      ...data,
    });

    return await this.auditWriteRepository.save(auditLog);
  }
}
