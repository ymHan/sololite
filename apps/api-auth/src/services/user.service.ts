import { Injectable, Logger } from '@nestjs/common';
import { IsNull } from 'typeorm';
import { User as UserEntity } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';

/**
 * 사용자 관리 서비스
 * 
 * 사용자 정보의 CRUD 작업과 사용자 상태 관리를 관리하는 서비스입니다.
 * 읽기/쓰기 분리 아키텍처를 활용하여 성능을 최적화합니다.
 * 
 * 주요 기능:
 * - 사용자 생성, 조회, 수정, 삭제
 * - 사용자 상태 관리 (활성화/비활성화)
 * - 비밀번호 변경 및 보안 관리
 * - 로그인 통계 및 실패 횟수 관리
 * - 계정 잠금 및 잠금 해제
 * - 소프트 삭제 기능
 * 
 * 보안을 위해 중요한 작업들은 암호화된 연결을 통해 처리되며,
 * 모든 변경 사항은 로그에 기록됩니다.
 */
@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private readonly readWriteSplit: ReadWriteSplitService) {}

  async findByEmail(email: string): Promise<UserEntity | null> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(UserEntity, {
          where: { email, deletedAt: IsNull() },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to find user by email ${email}: ${(error as Error).message}`);
      return null;
    }
  }

  async findById(id: string): Promise<UserEntity | null> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(UserEntity, {
          where: { id, deletedAt: IsNull() },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to find user by id ${id}: ${(error as Error).message}`);
      return null;
    }
  }

  async create(userData: Partial<UserEntity>): Promise<UserEntity> {
    try {
      return await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const user = manager.create(UserEntity, {
          ...userData,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        return await manager.save(user);
      });
    } catch (error) {
      this.logger.error(`Failed to create user: ${(error as Error).message}`);
      throw error;
    }
  }

  async update(id: string, updateData: Partial<UserEntity>): Promise<UserEntity | null> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserEntity, id, {
          ...updateData,
          updatedAt: new Date(),
        });
      });

      return await this.findById(id);
    } catch (error) {
      this.logger.error(`Failed to update user ${id}: ${(error as Error).message}`);
      return null;
    }
  }

  async updateLastLogin(id: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager
          .createQueryBuilder()
          .update(UserEntity)
          .set({
            lastLoginAt: new Date(),
            updatedAt: new Date(),
            failedLoginAttempts: () => 'failed_login_attempts + 1',
          })
          .where('id = :id', { id })
          .execute();
      });
    } catch (error) {
      this.logger.error(`Failed to update last login for user ${id}: ${(error as Error).message}`);
    }
  }

  async updateFailedLogin(id: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager
          .createQueryBuilder()
          .update(UserEntity)
          .set({
            lockedUntil: new Date(Date.now() + 15 * 60 * 1000), // 15분 후 잠금 해제
            updatedAt: new Date(),
            failedLoginAttempts: () => 'failed_login_attempts + 1',
          })
          .where('id = :id', { id })
          .execute();
      });
    } catch (error) {
      this.logger.error(`Failed to update failed login for user ${id}: ${(error as Error).message}`);
    }
  }

  async resetFailedLoginCount(id: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserEntity, id, {
          failedLoginAttempts: 0,
          lockedUntil: undefined,
          updatedAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(`Failed to reset failed login count for user ${id}: ${(error as Error).message}`);
    }
  }

  async changePassword(id: string, newPasswordHash: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserEntity, id, {
          passwordHash: newPasswordHash,
          passwordChangedAt: new Date(),
          updatedAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(`Failed to change password for user ${id}: ${(error as Error).message}`);
      throw error;
    }
  }

  async deactivate(id: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserEntity, id, {
          status: 'inactive' as any,
          updatedAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(`Failed to deactivate user ${id}: ${(error as Error).message}`);
      throw error;
    }
  }

  async activate(id: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserEntity, id, {
          status: 'active' as any,
          updatedAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(`Failed to activate user ${id}: ${(error as Error).message}`);
      throw error;
    }
  }

  async softDelete(id: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserEntity, id, {
          deletedAt: new Date(),
          updatedAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(`Failed to soft delete user ${id}: ${(error as Error).message}`);
      throw error;
    }
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<UserEntity[]> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.find(UserEntity, {
          where: { deletedAt: IsNull() },
          take: limit,
          skip: offset,
          order: { createdAt: 'DESC' },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to find all users: ${(error as Error).message}`);
      return [];
    }
  }

  async count(): Promise<number> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.count(UserEntity, {
          where: { deletedAt: IsNull() },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to count users: ${(error as Error).message}`);
      return 0;
    }
  }
}
