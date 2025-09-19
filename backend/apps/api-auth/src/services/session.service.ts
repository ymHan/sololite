import { Injectable, Logger } from '@nestjs/common';
import { UserSession } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  async createSession(
    userId: string,
    deviceFingerprint?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<UserSession> {
    try {
      return await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const session = manager.create(UserSession, {
          userId,
          sessionTokenHash: `hash_${Date.now()}_${Math.random()}`,
          deviceFingerprint,
          ipAddress,
          userAgent,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7일
          lastAccessedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        return await manager.save(session);
      });
    } catch (error) {
      this.logger.error(`Failed to create session for user ${userId}: ${error.message}`);
      throw error;
    }
  }

  async validateSession(sessionId: string, deviceFingerprint?: string): Promise<UserSession | null> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        const session = await manager.findOne(UserSession, {
          where: { 
            id: sessionId, 
            deletedAt: null,
          },
        });

        if (!session) {
          return null;
        }

        // 만료 확인
        if (session.expiresAt < new Date()) {
          await this.invalidateSession(sessionId);
          return null;
        }

        // 디바이스 핑거프린트 검증 (선택적)
        if (deviceFingerprint && session.deviceFingerprint && 
            session.deviceFingerprint !== deviceFingerprint) {
          this.logger.warn(`Device fingerprint mismatch for session ${sessionId}`);
        }

        // 마지막 활동 시간 업데이트
        await this.updateLastActivity(sessionId);

        return session;
      });
    } catch (error) {
      this.logger.error(`Failed to validate session ${sessionId}: ${error.message}`);
      return null;
    }
  }

  async invalidateSession(sessionId: string): Promise<void> {
    try {
      await this.sessionWriteRepo.update(sessionId, {
        isActive: false,
        deletedAt: new Date(),
        updatedAt: new Date(),
      });

      this.logger.log(`Session ${sessionId} invalidated`);
    } catch (error) {
      this.logger.error(`Failed to invalidate session ${sessionId}: ${error.message}`);
    }
  }

  async invalidateUserSessions(userId: string, excludeSessionId?: string): Promise<void> {
    try {
      const updateData: any = {
        isActive: false,
        deletedAt: new Date(),
        updatedAt: new Date(),
      };

      if (excludeSessionId) {
        await this.sessionWriteRepo
          .createQueryBuilder()
          .update(UserSession)
          .set(updateData)
          .where('user_id = :userId', { userId })
          .andWhere('id != :excludeSessionId', { excludeSessionId })
          .execute();
      } else {
        await this.sessionWriteRepo.update(
          { userId, isActive: true },
          updateData
        );
      }

      this.logger.log(`All sessions invalidated for user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to invalidate user sessions for ${userId}: ${error.message}`);
    }
  }

  async updateLastActivity(sessionId: string): Promise<void> {
    try {
      await this.sessionWriteRepo.update(sessionId, {
        lastActivityAt: new Date(),
        updatedAt: new Date(),
      });
    } catch (error) {
      this.logger.error(`Failed to update last activity for session ${sessionId}: ${error.message}`);
    }
  }

  async findUserSessions(userId: string, limit: number = 50): Promise<UserSession[]> {
    try {
      return await this.sessionReadRepo.find({
        where: { 
          userId, 
          isActive: true,
          deletedAt: null,
        },
        take: limit,
        order: { lastActivityAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error(`Failed to find sessions for user ${userId}: ${error.message}`);
      return [];
    }
  }

  async cleanupExpiredSessions(): Promise<number> {
    try {
      const result = await this.sessionWriteRepo
        .createQueryBuilder()
        .update(UserSession)
        .set({
          isActive: false,
          deletedAt: new Date(),
          updatedAt: new Date(),
        })
        .where('expires_at < :now', { now: new Date() })
        .andWhere('is_active = :active', { active: true })
        .execute();

      const cleanedCount = result.affected || 0;
      this.logger.log(`Cleaned up ${cleanedCount} expired sessions`);
      
      return cleanedCount;
    } catch (error) {
      this.logger.error(`Failed to cleanup expired sessions: ${error.message}`);
      return 0;
    }
  }

  async getSessionStats(): Promise<{
    totalActive: number;
    totalExpired: number;
    totalInactive: number;
  }> {
    try {
      const [totalActive, totalExpired, totalInactive] = await Promise.all([
        this.sessionReadRepo.count({
          where: { isActive: true, deletedAt: null },
        }),
        this.sessionReadRepo.count({
          where: { 
            expiresAt: () => 'expires_at < NOW()',
            isActive: true,
            deletedAt: null,
          },
        }),
        this.sessionReadRepo.count({
          where: { isActive: false, deletedAt: null },
        }),
      ]);

      return {
        totalActive,
        totalExpired,
        totalInactive,
      };
    } catch (error) {
      this.logger.error(`Failed to get session stats: ${error.message}`);
      return {
        totalActive: 0,
        totalExpired: 0,
        totalInactive: 0,
      };
    }
  }
}
