import { Injectable, Logger } from '@nestjs/common';
import { User as UserEntity } from '@libs/entities/auth-service';
import { ReadWriteSplitService } from '@libs/saga';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  async findByEmail(email: string): Promise<UserEntity | null> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(UserEntity, {
          where: { email, deletedAt: null },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to find user by email ${email}: ${error.message}`);
      return null;
    }
  }

  async findById(id: string): Promise<UserEntity | null> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(UserEntity, {
          where: { id, deletedAt: null },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to find user by id ${id}: ${error.message}`);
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
      this.logger.error(`Failed to create user: ${error.message}`);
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
      this.logger.error(`Failed to update user ${id}: ${error.message}`);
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
      this.logger.error(`Failed to update last login for user ${id}: ${error.message}`);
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
      this.logger.error(`Failed to update failed login for user ${id}: ${error.message}`);
    }
  }

  async resetFailedLoginCount(id: string): Promise<void> {
    try {
      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(UserEntity, id, {
          failedLoginAttempts: 0,
          lockedUntil: null,
          updatedAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(`Failed to reset failed login count for user ${id}: ${error.message}`);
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
      this.logger.error(`Failed to change password for user ${id}: ${error.message}`);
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
      this.logger.error(`Failed to deactivate user ${id}: ${error.message}`);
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
      this.logger.error(`Failed to activate user ${id}: ${error.message}`);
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
      this.logger.error(`Failed to soft delete user ${id}: ${error.message}`);
      throw error;
    }
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<UserEntity[]> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.find(UserEntity, {
          where: { deletedAt: null },
          take: limit,
          skip: offset,
          order: { createdAt: 'DESC' },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to find all users: ${error.message}`);
      return [];
    }
  }

  async count(): Promise<number> {
    try {
      return await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.count(UserEntity, {
          where: { deletedAt: null },
        });
      });
    } catch (error) {
      this.logger.error(`Failed to count users: ${error.message}`);
      return 0;
    }
  }
}
