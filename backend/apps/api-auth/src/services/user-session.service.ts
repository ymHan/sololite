import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSession } from '../entities/mock-entities';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserSessionService {
  constructor(
    @InjectRepository(UserSession)
    private readonly sessionRepository: Repository<UserSession>,
  ) {}

  async create(data: Partial<UserSession>): Promise<UserSession> {
    const session = this.sessionRepository.create(data);
    return this.sessionRepository.save(session);
  }

  async findById(id: string): Promise<UserSession> {
    const session = await this.sessionRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    return session;
  }

  async findByAccessToken(accessToken: string): Promise<UserSession | null> {
    const sessions = await this.sessionRepository.find({
      where: { deletedAt: null },
    });

    for (const session of sessions) {
      if (await bcrypt.compare(accessToken, session.sessionTokenHash)) {
        return session;
      }
    }

    return null;
  }

  async findByRefreshToken(refreshToken: string): Promise<UserSession | null> {
    const sessions = await this.sessionRepository.find({
      where: { deletedAt: null },
    });

    for (const session of sessions) {
      if (
        session.refreshTokenHash &&
        (await bcrypt.compare(refreshToken, session.refreshTokenHash))
      ) {
        return session;
      }
    }

    return null;
  }

  async findByUser(userId: string): Promise<UserSession[]> {
    return this.sessionRepository.find({
      where: { userId, deletedAt: null },
      order: { lastAccessedAt: 'DESC' },
    });
  }

  async update(id: string, data: Partial<UserSession>): Promise<UserSession> {
    await this.sessionRepository.update(id, data);
    return this.findById(id);
  }

  async revoke(id: string, reason?: string): Promise<void> {
    await this.sessionRepository.update(id, {
      deletedAt: new Date(),
    });
  }

  async revokeAllUserSessions(userId: string, reason?: string): Promise<void> {
    await this.sessionRepository.update({ userId, deletedAt: null }, { deletedAt: new Date() });
  }

  async cleanupExpiredSessions(): Promise<number> {
    const result = await this.sessionRepository
      .createQueryBuilder()
      .delete()
      .where('expiresAt < :now', { now: new Date() })
      .andWhere('deletedAt IS NULL')
      .execute();

    return result.affected || 0;
  }
}
