import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions, MoreThan } from 'typeorm';
import { AdminSession } from '@libs/entities/admin-service';
import {
  CreateAdminSessionDto,
  UpdateAdminSessionDto,
  ListAdminSessionsDto,
  TerminateSessionDto,
  TerminateAllSessionsDto,
} from '../dto/admin-session.dto';

@Injectable()
export class AdminSessionService {
  private readonly logger = new Logger(AdminSessionService.name);

  constructor(
    @InjectRepository(AdminSession)
    private readonly adminSessionRepository: Repository<AdminSession>,
  ) {}

  async create(createAdminSessionDto: CreateAdminSessionDto): Promise<AdminSession> {
    this.logger.debug(`Creating session for admin: ${createAdminSessionDto.adminId}`);

    const session = this.adminSessionRepository.create({
      adminId: createAdminSessionDto.adminId,
      userAgent: createAdminSessionDto.userAgent,
      ipAddress: createAdminSessionDto.ipAddress,
    });

    const savedSession = await this.adminSessionRepository.save(session);

    this.logger.log(`Created session: ${savedSession.id}`);
    return savedSession;
  }

  async findOne(id: string): Promise<AdminSession> {
    this.logger.debug(`Finding session: ${id}`);

    const session = await this.adminSessionRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['admin'],
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${id} not found`);
    }

    return session;
  }

  async findAll(listAdminSessionsDto: ListAdminSessionsDto): Promise<AdminSession[]> {
    this.logger.debug(`Finding sessions for admin: ${listAdminSessionsDto.adminId}`);

    const whereConditions: any = {
      adminId: listAdminSessionsDto.adminId,
      deletedAt: null,
    };

    // 날짜 범위 필터
    if (listAdminSessionsDto.fromDate || listAdminSessionsDto.toDate) {
      whereConditions.createdAt = {};
      
      if (listAdminSessionsDto.fromDate) {
        whereConditions.createdAt.$gte = new Date(listAdminSessionsDto.fromDate);
      }
      
      if (listAdminSessionsDto.toDate) {
        whereConditions.createdAt.$lte = new Date(listAdminSessionsDto.toDate);
      }
    }

    const options: FindManyOptions<AdminSession> = {
      where: whereConditions,
      relations: ['admin'],
      skip: (listAdminSessionsDto.page - 1) * listAdminSessionsDto.pageSize,
      take: listAdminSessionsDto.pageSize,
      order: { lastSeenAt: 'DESC' },
    };

    return this.adminSessionRepository.find(options);
  }

  async update(id: string, updateAdminSessionDto: UpdateAdminSessionDto): Promise<AdminSession> {
    this.logger.debug(`Updating session: ${id}`);

    const session = await this.findOne(id);

    Object.assign(session, updateAdminSessionDto);
    
    if (updateAdminSessionDto.lastSeenAt) {
      session.lastSeenAt = new Date(updateAdminSessionDto.lastSeenAt);
    }

    const updatedSession = await this.adminSessionRepository.save(session);

    this.logger.log(`Updated session: ${id}`);
    return updatedSession;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting session: ${id}`);

    const session = await this.findOne(id);
    session.deletedAt = new Date();
    await this.adminSessionRepository.save(session);

    this.logger.log(`Soft deleted session: ${id}`);
  }

  async updateLastSeen(id: string): Promise<AdminSession> {
    this.logger.debug(`Updating last seen for session: ${id}`);

    const session = await this.findOne(id);
    session.lastSeenAt = new Date();
    const updatedSession = await this.adminSessionRepository.save(session);

    this.logger.log(`Updated last seen for session: ${id}`);
    return updatedSession;
  }

  async terminateSession(terminateSessionDto: TerminateSessionDto): Promise<void> {
    this.logger.debug(`Terminating session: ${terminateSessionDto.sessionId}`);

    await this.remove(terminateSessionDto.sessionId);

    this.logger.log(`Terminated session: ${terminateSessionDto.sessionId}`);
  }

  async terminateAllSessions(terminateAllSessionsDto: TerminateAllSessionsDto): Promise<void> {
    this.logger.debug(`Terminating all sessions for admin: ${terminateAllSessionsDto.adminId}`);

    const sessions = await this.adminSessionRepository.find({
      where: {
        adminId: terminateAllSessionsDto.adminId,
        deletedAt: null,
      },
    });

    for (const session of sessions) {
      session.deletedAt = new Date();
      await this.adminSessionRepository.save(session);
    }

    this.logger.log(`Terminated all sessions for admin: ${terminateAllSessionsDto.adminId}`);
  }

  async findActiveSessions(adminId: string): Promise<AdminSession[]> {
    this.logger.debug(`Finding active sessions for admin: ${adminId}`);

    // 24시간 이내의 활성 세션
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    return this.adminSessionRepository.find({
      where: {
        adminId,
        deletedAt: null,
        lastSeenAt: { $gte: oneDayAgo } as any,
      },
      relations: ['admin'],
      order: { lastSeenAt: 'DESC' },
    });
  }

  async cleanupExpiredSessions(): Promise<number> {
    this.logger.debug(`Cleaning up expired sessions`);

    // 30일 이전의 세션들 정리
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const expiredSessions = await this.adminSessionRepository.find({
      where: {
        deletedAt: null,
        lastSeenAt: { $lt: thirtyDaysAgo } as any,
      },
    });

    let cleanedCount = 0;
    for (const session of expiredSessions) {
      session.deletedAt = new Date();
      await this.adminSessionRepository.save(session);
      cleanedCount++;
    }

    this.logger.log(`Cleaned up ${cleanedCount} expired sessions`);
    return cleanedCount;
  }

  async findByAdmin(adminId: string): Promise<AdminSession[]> {
    this.logger.debug(`Finding sessions for admin: ${adminId}`);

    return await this.adminSessionRepository.find({
      where: { adminId, deletedAt: null },
      relations: ['admin'],
      order: { createdAt: 'DESC' },
    });
  }

  async findActiveByAdmin(adminId: string): Promise<AdminSession[]> {
    this.logger.debug(`Finding active sessions for admin: ${adminId}`);

    return await this.adminSessionRepository.find({
      where: { 
        adminId, 
        deletedAt: null,
        expiresAt: MoreThan(new Date()),
      },
      relations: ['admin'],
      order: { lastSeenAt: 'DESC' },
    });
  }

  async refresh(sessionId: string, refreshData?: any): Promise<AdminSession> {
    this.logger.debug(`Refreshing session: ${sessionId}`);

    const session = await this.findOne(sessionId);
    session.lastSeenAt = new Date();
    
    if (refreshData) {
      if (refreshData.userAgent) session.userAgent = refreshData.userAgent;
      if (refreshData.ipAddress) session.ipAddress = refreshData.ipAddress;
    }

    return await this.adminSessionRepository.save(session);
  }
}
