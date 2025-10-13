import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { UserSession } from '@libs/entities/auth-service/user-session.entity';
import { ReadWriteSplitService } from '@libs/saga';

/**
 * 세션 서비스 인터페이스
 * 
 * 사용자 세션 관련 비즈니스 로직을 정의하는 인터페이스입니다.
 */
export interface ISessionService {
  createSession(userId: string, sessionData: Partial<UserSession>): Promise<UserSession>;
  findSessionByToken(sessionTokenHash: string): Promise<UserSession | null>;
  findUserSessions(userId: string): Promise<UserSession[]>;
  updateSessionLastSeen(sessionId: string): Promise<void>;
  invalidateSession(sessionId: string): Promise<void>;
  invalidateUserSessions(userId: string): Promise<void>;
  cleanupExpiredSessions(): Promise<void>;
}

/**
 * 세션 서비스
 * 
 * 사용자 세션 관련 비즈니스 로직을 처리하는 서비스입니다.
 * 세션 생성, 조회, 업데이트, 무효화 등의 기능을 제공합니다.
 * 
 * @Injectable SessionService
 * @implements ISessionService
 */
@Injectable()
export class SessionService implements ISessionService {
  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  /**
   * 새 세션을 생성합니다.
   * 
   * @param userId 사용자 ID
   * @param sessionData 세션 데이터
   * @returns 생성된 세션 엔티티
   */
  async createSession(userId: string, sessionData: Partial<UserSession>): Promise<UserSession> {
    try {
      if (!userId) {
        throw new BadRequestException('User ID is required');
      }

      if (!sessionData.sessionTokenHash) {
        throw new BadRequestException('Session token hash is required');
      }

      const savedSession = await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const session = manager.create(UserSession, {
          ...sessionData,
          userId,
          lastAccessedAt: new Date(),
        });

        return await manager.save(UserSession, session);
      });
      return savedSession;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to create session: ${error.message}`);
    }
  }

  /**
   * 세션 토큰 해시로 세션을 조회합니다.
   * 
   * @param sessionTokenHash 세션 토큰 해시
   * @returns 세션 엔티티 또는 null
   */
  async findSessionByToken(sessionTokenHash: string): Promise<UserSession | null> {
    try {
      if (!sessionTokenHash) {
        throw new BadRequestException('Session token hash is required');
      }

      const session = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(UserSession, {
          where: { sessionTokenHash },
          relations: ['user'],
        });
      });

      return session;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to find session by token: ${error.message}`);
    }
  }

  /**
   * 사용자의 모든 세션을 조회합니다.
   * 
   * @param userId 사용자 ID
   * @returns 사용자 세션 목록
   */
  async findUserSessions(userId: string): Promise<UserSession[]> {
    try {
      if (!userId) {
        throw new BadRequestException('User ID is required');
      }

      const sessions = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.find(UserSession, {
          where: { userId },
          order: { lastAccessedAt: 'DESC' },
        });
      });

      return sessions;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to find user sessions: ${error.message}`);
    }
  }

  /**
   * 세션의 마지막 접근 시간을 업데이트합니다.
   * 
   * @param sessionId 세션 ID
   */
  async updateSessionLastSeen(sessionId: string): Promise<void> {
    try {
      if (!sessionId) {
        throw new BadRequestException('Session ID is required');
      }

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserSession, sessionId, {
          lastAccessedAt: new Date(),
        });
      });
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to update session last seen: ${error.message}`);
    }
  }

  /**
   * 특정 세션을 무효화합니다.
   * 
   * @param sessionId 세션 ID
   */
  async invalidateSession(sessionId: string): Promise<void> {
    try {
      if (!sessionId) {
        throw new BadRequestException('Session ID is required');
      }

      const session = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(UserSession, {
          where: { id: sessionId },
        });
      });

      if (!session) {
        throw new NotFoundException('Session not found');
      }

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.softDelete(UserSession, sessionId);
      });
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to invalidate session: ${error.message}`);
    }
  }

  /**
   * 사용자의 모든 세션을 무효화합니다.
   * 
   * @param userId 사용자 ID
   */
  async invalidateUserSessions(userId: string): Promise<void> {
    try {
      if (!userId) {
        throw new BadRequestException('User ID is required');
      }

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.softDelete(UserSession, { userId });
      });
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to invalidate user sessions: ${error.message}`);
    }
  }

  /**
   * 만료된 세션들을 정리합니다.
   */
  async cleanupExpiredSessions(): Promise<void> {
    try {
      const now = new Date();
      
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager
          .createQueryBuilder(UserSession, 'session')
          .softDelete()
          .where('session.expiresAt < :now', { now })
          .execute();
      });
    } catch (error) {
      throw new Error(`Failed to cleanup expired sessions: ${error.message}`);
    }
  }

  /**
   * 세션이 유효한지 확인합니다.
   * 
   * @param sessionId 세션 ID
   * @returns 세션 유효성
   */
  async isSessionValid(sessionId: string): Promise<boolean> {
    try {
      if (!sessionId) {
        return false;
      }

      const session = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(UserSession, {
          where: { id: sessionId },
        });
      });

      if (!session) {
        return false;
      }

      // 만료 시간 확인
      if (session.expiresAt && session.expiresAt < new Date()) {
        return false;
      }

      return true;
    } catch (error) {
      return false;
    }
  }
}
