import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Repository, IsNull } from 'typeorm';
import { User, UserStatus } from '@libs/entities/auth-service/user.entity';
import { hashPassword, comparePassword } from '@libs/shared/utils/password.utils';
import { ReadWriteSplitService } from '@libs/saga';

/**
 * 사용자 생성/수정을 위한 인터페이스
 */
export interface CreateUserData {
  email: string;
  password: string;
  status?: UserStatus;
  partnerId?: string;
}

export interface UpdateUserData {
  email?: string;
  password?: string;
  status?: UserStatus;
  partnerId?: string;
}

/**
 * 사용자 서비스 인터페이스
 * 
 * 사용자 관련 비즈니스 로직을 정의하는 인터페이스입니다.
 */
export interface IUserService {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  createUser(userData: Partial<User>): Promise<User>;
  updateUser(id: string, userData: Partial<User>): Promise<User>;
  validatePassword(password: string, hashedPassword: string): Promise<boolean>;
  hashPassword(password: string): Promise<string>;
  updateLastLogin(id: string): Promise<void>;
  lockUser(id: string, until?: Date): Promise<void>;
  unlockUser(id: string): Promise<void>;
  updateUserStatus(id: string, status: UserStatus): Promise<void>;
}

/**
 * 사용자 서비스
 * 
 * 사용자 관련 비즈니스 로직을 처리하는 서비스입니다.
 * 사용자 CRUD, 인증, 권한 관리 등의 기능을 제공합니다.
 * 
 * @Injectable UserService
 * @implements IUserService
 */
@Injectable()
export class UserService implements IUserService {
  constructor(
    private readonly readWriteSplit: ReadWriteSplitService,
  ) {}

  /**
   * 이메일로 사용자를 조회합니다.
   * 
   * @param email 사용자 이메일
   * @returns 사용자 엔티티 또는 null
   */
  async findByEmail(email: string): Promise<User | null> {
    try {
      if (!email) {
        throw new BadRequestException('Email is required');
      }

      const user = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(User, {
          where: { email: email.toLowerCase() },
          relations: ['roles', 'roles.permissions'],
        });
      });

      return user;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to find user by email: ${error.message}`);
    }
  }

  /**
   * ID로 사용자를 조회합니다.
   * 
   * @param id 사용자 ID
   * @returns 사용자 엔티티 또는 null
   */
  async findById(id: string): Promise<User | null> {
    try {
      if (!id) {
        throw new BadRequestException('User ID is required');
      }

      const user = await this.readWriteSplit.runReadQuery(async (manager) => {
        return await manager.findOne(User, {
          where: { id },
          relations: ['roles', 'roles.permissions'],
        });
      });

      return user;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to find user by ID: ${error.message}`);
    }
  }

  /**
   * 새 사용자를 생성합니다.
   * 
   * @param userData 사용자 데이터
   * @returns 생성된 사용자 엔티티
   */
  async createUser(userData: CreateUserData): Promise<User> {
    try {
      if (!userData.email || !userData.password) {
        throw new BadRequestException('Email and password are required');
      }

      // 이메일 중복 확인
      const existingUser = await this.findByEmail(userData.email);
      if (existingUser) {
        throw new BadRequestException('User with this email already exists');
      }

      // 비밀번호 해시
      const hashedPassword = await this.hashPassword(userData.password);

      const savedUser = await this.readWriteSplit.runWriteTransaction(async (manager) => {
        const user = manager.create(User, {
          email: userData.email.toLowerCase(),
          passwordHash: hashedPassword,
          status: userData.status || UserStatus.PENDING,
          partnerId: userData.partnerId,
        });

        return await manager.save(User, user);
      });
      return savedUser;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to create user: ${error.message}`);
    }
  }

  /**
   * 사용자 정보를 업데이트합니다.
   * 
   * @param id 사용자 ID
   * @param userData 업데이트할 사용자 데이터
   * @returns 업데이트된 사용자 엔티티
   */
  async updateUser(id: string, userData: UpdateUserData): Promise<User> {
    try {
      if (!id) {
        throw new BadRequestException('User ID is required');
      }

      const user = await this.findById(id);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      // 비밀번호가 포함된 경우 해시 처리
      if (userData.password) {
        user.passwordHash = await this.hashPassword(userData.password);
        user.passwordChangedAt = new Date();
      }

      // 이메일이 변경된 경우 중복 확인
      if (userData.email && userData.email !== user.email) {
        const existingUser = await this.findByEmail(userData.email);
        if (existingUser) {
          throw new BadRequestException('User with this email already exists');
        }
        user.email = userData.email.toLowerCase();
      }

      // 다른 필드들 업데이트
      if (userData.status !== undefined) user.status = userData.status;
      if (userData.partnerId !== undefined) user.partnerId = userData.partnerId;

      const updatedUser = await this.readWriteSplit.runWriteTransaction(async (manager) => {
        return await manager.save(User, user);
      });
      return updatedUser;
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to update user: ${error.message}`);
    }
  }

  /**
   * 비밀번호를 검증합니다.
   * 
   * @param password 평문 비밀번호
   * @param hashedPassword 해시된 비밀번호
   * @returns 비밀번호 일치 여부
   */
  async validatePassword(password: string, hashedPassword: string): Promise<boolean> {
    try {
      return await comparePassword(password, hashedPassword);
    } catch (error) {
      throw new Error(`Password validation failed: ${error.message}`);
    }
  }

  /**
   * 비밀번호를 해시합니다.
   * 
   * @param password 평문 비밀번호
   * @returns 해시된 비밀번호
   */
  async hashPassword(password: string): Promise<string> {
    try {
      return await hashPassword(password);
    } catch (error) {
      throw new Error(`Password hashing failed: ${error.message}`);
    }
  }

  /**
   * 사용자의 마지막 로그인 시간을 업데이트합니다.
   * 
   * @param id 사용자 ID
   */
  async updateLastLogin(id: string): Promise<void> {
    try {
      if (!id) {
        throw new BadRequestException('User ID is required');
      }

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(User, id, {
          lastLoginAt: new Date(),
        });
      });
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new Error(`Failed to update last login: ${error.message}`);
    }
  }

  /**
   * 사용자를 잠급니다.
   * 
   * @param id 사용자 ID
   * @param until 잠금 해제 시간 (선택사항)
   */
  async lockUser(id: string, until?: Date): Promise<void> {
    try {
      if (!id) {
        throw new BadRequestException('User ID is required');
      }

      const user = await this.findById(id);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(User, id, {
          status: UserStatus.LOCKED,
          lockedUntil: until || new Date(Date.now() + 24 * 60 * 60 * 1000), // 기본 24시간
        });
      });
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to lock user: ${error.message}`);
    }
  }

  /**
   * 사용자 잠금을 해제합니다.
   * 
   * @param id 사용자 ID
   */
  async unlockUser(id: string): Promise<void> {
    try {
      if (!id) {
        throw new BadRequestException('User ID is required');
      }

      const user = await this.findById(id);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(User, id, {
          status: UserStatus.ACTIVE,
          lockedUntil: undefined,
        });
      });
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to unlock user: ${error.message}`);
    }
  }

  /**
   * 사용자 상태를 업데이트합니다.
   * 
   * @param id 사용자 ID
   * @param status 새로운 상태
   */
  async updateUserStatus(id: string, status: UserStatus): Promise<void> {
    try {
      if (!id) {
        throw new BadRequestException('User ID is required');
      }

      if (!Object.values(UserStatus).includes(status)) {
        throw new BadRequestException('Invalid user status');
      }

      const user = await this.findById(id);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      await this.readWriteSplit.runWriteTransaction(async (manager) => {
        await manager.update(User, id, { status });
      });
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to update user status: ${error.message}`);
    }
  }

  /**
   * 사용자의 권한을 조회합니다.
   * 
   * @param id 사용자 ID
   * @returns 사용자 권한 목록
   */
  async getUserPermissions(id: string): Promise<string[]> {
    try {
      if (!id) {
        throw new BadRequestException('User ID is required');
      }

      const user = await this.findById(id);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const permissions: string[] = [];
      
      // 사용자의 역할에서 권한 추출
      if (user.roles) {
        for (const role of user.roles) {
          if (role.permissions) {
            for (const permission of role.permissions) {
              permissions.push(permission.code);
            }
          }
        }
      }

      return [...new Set(permissions)]; // 중복 제거
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to get user permissions: ${error.message}`);
    }
  }
}
