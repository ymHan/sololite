import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions, Like, ILike } from 'typeorm';
import { User, UserStatus } from '@libs/entities/auth-service';
import { CreateUserDto, UpdateUserDto, UserListDto } from '../dto/user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser && !existingUser.deletedAt) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(createUserDto.password, 12);

    // Create user
    const user = this.userRepository.create({
      ...createUserDto,
      passwordHash: hashedPassword,
      passwordAlgo: 'bcrypt',
      status: UserStatus.PENDING,
      passwordChangedAt: new Date(),
    });

    const savedUser = await this.userRepository.save(user);

    // Remove password hash from response
    delete savedUser.passwordHash;
    return savedUser;
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id, deletedAt: null },
      relations: [
        'userRoles',
        'userRoles.role',
        'userRoles.role.rolePermissions',
        'userRoles.role.rolePermissions.permission',
      ],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Remove password hash from response
    delete user.passwordHash;
    return user;
  }

  async findAll(userListDto: UserListDto): Promise<{ users: User[]; total: number }> {
    const { page = 1, limit = 10, search, partnerId, status, isSystem } = userListDto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.userRoles', 'userRoles')
      .leftJoinAndSelect('userRoles.role', 'role')
      .where('user.deletedAt IS NULL');

    // Apply filters
    if (search) {
      queryBuilder.andWhere(
        '(user.email ILIKE :search OR user.displayName ILIKE :search OR user.phone ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (partnerId) {
      queryBuilder.andWhere('user.partnerId = :partnerId', { partnerId });
    }

    if (status) {
      queryBuilder.andWhere('user.status = :status', { status });
    }

    if (isSystem !== undefined) {
      queryBuilder.andWhere('user.isSystem = :isSystem', { isSystem });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const users = await queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany();

    // Remove password hashes from response
    users.forEach((user) => delete user.passwordHash);

    return { users, total };
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    // Check if email is being changed and if it's already taken
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });

      if (existingUser && existingUser.id !== id && !existingUser.deletedAt) {
        throw new ConflictException('User with this email already exists');
      }
    }

    // Hash new password if provided
    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 12);
    }

    // Update user
    await this.userRepository.update(id, {
      ...updateUserDto,
      passwordHash: updateUserDto.password,
      passwordChangedAt: updateUserDto.password ? new Date() : user.passwordChangedAt,
    });

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);

    // Soft delete
    await this.userRepository.update(id, {
      deletedAt: new Date(),
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email, deletedAt: null },
    });
  }

  async validateCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.findByEmail(email);

    if (!user || !user.passwordHash) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    return isPasswordValid ? user : null;
  }

  async lockUser(userId: string, durationMinutes: number = 60, reason?: string): Promise<void> {
    const user = await this.findOne(userId);

    const lockedUntil = new Date();
    lockedUntil.setMinutes(lockedUntil.getMinutes() + durationMinutes);

    await this.userRepository.update(userId, {
      lockedUntil,
      status: UserStatus.LOCKED,
    });
  }

  async unlockUser(userId: string, reason?: string): Promise<void> {
    const user = await this.findOne(userId);

    await this.userRepository.update(userId, {
      lockedUntil: null,
      failedLoginAttempts: 0,
      status: user.status === UserStatus.LOCKED ? UserStatus.ACTIVE : user.status,
    });
  }

  async incrementFailedAttempts(userId: string): Promise<void> {
    await this.userRepository.increment({ id: userId }, 'failedLoginAttempts', 1);
  }

  async resetFailedAttempts(userId: string): Promise<void> {
    await this.userRepository.update(userId, {
      failedLoginAttempts: 0,
    });
  }

  async updateLastLogin(userId: string, ipAddress?: string): Promise<void> {
    await this.userRepository.update(userId, {
      lastLoginAt: new Date(),
      lastLoginIp: ipAddress,
      failedLoginAttempts: 0,
    });
  }

  async checkAccountLock(userId: string): Promise<{ isLocked: boolean; reason?: string }> {
    const user = await this.findOne(userId);

    if (user.status === UserStatus.LOCKED) {
      return { isLocked: true, reason: 'Account is locked by admin' };
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return { isLocked: true, reason: 'Account is temporarily locked due to failed attempts' };
    }

    if (user.passwordExpiresAt && user.passwordExpiresAt < new Date()) {
      return { isLocked: true, reason: 'Password has expired' };
    }

    return { isLocked: false };
  }

  async findPendingUsers(): Promise<User[]> {
    const users = await this.userRepository.find({
      where: { status: UserStatus.PENDING, deletedAt: null },
      order: { createdAt: 'DESC' },
    });

    users.forEach((user) => delete user.passwordHash);
    return users;
  }

  async findExpiredUsers(): Promise<User[]> {
    const users = await this.userRepository
      .createQueryBuilder('user')
      .where('user.deletedAt IS NULL')
      .andWhere('user.passwordExpiresAt < :now', { now: new Date() })
      .orderBy('user.createdAt', 'DESC')
      .getMany();

    users.forEach((user) => delete user.passwordHash);
    return users;
  }

  async findLockedUsers(): Promise<User[]> {
    const users = await this.userRepository
      .createQueryBuilder('user')
      .where('user.deletedAt IS NULL')
      .andWhere('user.status = :status OR user.lockedUntil > :now', {
        status: UserStatus.LOCKED,
        now: new Date(),
      })
      .orderBy('user.createdAt', 'DESC')
      .getMany();

    users.forEach((user) => delete user.passwordHash);
    return users;
  }
}
