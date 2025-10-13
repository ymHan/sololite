import { Injectable, Logger } from '@nestjs/common';
import { Not, IsNull } from 'typeorm';
import { UserSession } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';

/**
 * 세션 관리 서비스
 * 
 * 사용자 세션의 생성, 유효성 검증, 만료 처리를 관리하는 서비스입니다.
 * 보안을 위해 디바이스 핑거프린트 검증과 세션 만료 정책을 제공합니다.
 * 
 * 주요 기능:
 * - 사용자 세션 생성 및 관리
 * - 세션 유효성 검증
 * - 세션 만료 및 무효화 처리
 * - 사용자별 모든 세션 무효화
 * - 세션 활동 시간 추적
 * - 만료된 세션 정리
 * - 세션 통계 조회
 * 
 * 보안을 위해 디바이스 핑거프린트 검증을 지원하며,
 * 정기적으로 만료된 세션을 정리하는 기능을 제공합니다.
 */
@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(private readonly readWriteSplit: ReadWriteSplitService) {}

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
          deviceFingerprint: deviceFingerprint || undefined,
          ipAddress: ipAddress || undefined,
          userAgent: userAgent || undefined,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7일
          lastAccessedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        return await manager.save(session);
      });
    } catch (error) {
      this.logger.error(`Failed to create session for user ${userId}: ${(error as Error).message}`);
      throw error;
    }
  }

  async validateSession(
    sessionId: string,
    deviceFingerprint?: string,
  ): Promise<UserSession | null> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        const session = await manager.findOne(UserSession, {
          where: {
            id: sessionId,
            deletedAt: IsNull(),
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
        if (
          deviceFingerprint &&
          session.deviceFingerprint &&
          session.deviceFingerprint !== deviceFingerprint
        ) {
          this.logger.warn(`Device fingerprint mismatch for session ${sessionId}`);
        }

        // 마지막 활동 시간 업데이트
        await this.updateLastActivity(sessionId);

        return session;
      });
    } catch (error) {
      this.logger.error(`Failed to validate session ${sessionId}: ${(error as Error).message}`);
      return null;
    }
  }

  async invalidateSession(sessionId: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserSession, sessionId, {
          deletedAt: new Date(),
          updatedAt: new Date(),
        });
      });

      this.logger.log(`Session ${sessionId} invalidated`);
    } catch (error) {
      this.logger.error(`Failed to invalidate session ${sessionId}: ${(error as Error).message}`);
    }
  }

  async invalidateUserSessions(userId: string, excludeSessionId?: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const updateData = {
          deletedAt: new Date(),
          updatedAt: new Date(),
        };

        if (excludeSessionId) {
          await manager
            .createQueryBuilder()
            .update(UserSession)
            .set(updateData)
            .where('userId = :userId', { userId })
            .andWhere('id != :excludeSessionId', { excludeSessionId })
            .execute();
        } else {
          await manager.update(UserSession, { userId }, updateData);
        }
      });

      this.logger.log(`All sessions invalidated for user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to invalidate user sessions for ${userId}: ${(error as Error).message}`);
    }
  }

  async updateLastActivity(sessionId: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserSession, sessionId, {
          lastAccessedAt: new Date(),
          updatedAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(
        `Failed to update last activity for session ${sessionId}: ${(error as Error).message}`,
      );
    }
  }

  async findUserSessions(userId: string, limit: number = 50): Promise<UserSession[]> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.find(UserSession, {
          where: {
            userId,
            deletedAt: IsNull(),
          },
          take: limit,
          order: { lastAccessedAt: 'DESC' },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to find sessions for user ${userId}: ${(error as Error).message}`);
      return [];
    }
  }

  async cleanupExpiredSessions(): Promise<number> {
    try {
      return await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const result = await manager
          .createQueryBuilder()
          .update(UserSession)
          .set({
            deletedAt: new Date(),
            updatedAt: new Date(),
          })
          .where('expiresAt < :now', { now: new Date() })
          .andWhere('deletedAt IS NULL')
          .execute();

        const cleanedCount = result.affected || 0;
        this.logger.log(`Cleaned up ${cleanedCount} expired sessions`);

        return cleanedCount;
      });
    } catch (error) {
      this.logger.error(`Failed to cleanup expired sessions: ${(error as Error).message}`);
      return 0;
    }
  }

  async getSessionStats(): Promise<{
    totalActive: number;
    totalExpired: number;
    totalInactive: number;
  }> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        const [totalActive, totalExpired, totalInactive] = await Promise.all([
          manager.count(UserSession, {
            where: { deletedAt: IsNull() },
          }),
          manager
            .createQueryBuilder()
            .select('COUNT(*)', 'count')
            .from(UserSession, 'session')
            .where('session.expiresAt < :now', { now: new Date() })
            .andWhere('session.deletedAt IS NULL')
            .getRawOne()
            .then((result) => parseInt(result.count) || 0),
          manager.count(UserSession, {
            where: { deletedAt: Not(IsNull()) },
          }),
        ]);

        return {
          totalActive,
          totalExpired,
          totalInactive,
        };
      });
    } catch (error) {
      this.logger.error(`Failed to get session stats: ${(error as Error).message}`);
      return {
        totalActive: 0,
        totalExpired: 0,
        totalInactive: 0,
      };
    }
  }
}
