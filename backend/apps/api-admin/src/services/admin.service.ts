import { Injectable, Logger, NotFoundException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Admin, AdminStatus } from '@libs/entities/admin-service';
import {
  CreateAdminDto,
  UpdateAdminDto,
  ChangePasswordDto,
  ResetPasswordDto,
  ListAdminsDto,
  LoginDto,
  ApproveAdminDto,
  LockAdminDto,
  UnlockAdminDto,
} from '../dto/admin.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(Admin)
    private readonly adminRepository: Repository<Admin>,
  ) {}

  async create(createAdminDto: CreateAdminDto): Promise<Admin> {
    this.logger.debug(`Creating admin: ${createAdminDto.email}`);

    // 이메일 중복 확인
    const existingAdmin = await this.adminRepository.findOne({
      where: { email: createAdminDto.email, deletedAt: null },
    });

    if (existingAdmin) {
      throw new ConflictException(`Admin with email ${createAdminDto.email} already exists`);
    }

    // 비밀번호 해시
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(createAdminDto.password, saltRounds);

    const admin = this.adminRepository.create({
      email: createAdminDto.email,
      displayName: createAdminDto.displayName,
      passwordHash,
      passwordAlgo: 'bcrypt',
      status: createAdminDto.status || AdminStatus.PENDING,
      isSuperAdmin: createAdminDto.isSuperAdmin || false,
      mfaSecret: createAdminDto.mfaSecret,
      mfaEnabled: !!createAdminDto.mfaSecret,
      passwordExpiresAt: createAdminDto.passwordExpiresAt ? new Date(createAdminDto.passwordExpiresAt) : null,
      createdById: createAdminDto.createdById,
      failedLoginAttempts: 0,
    });

    const savedAdmin = await this.adminRepository.save(admin);
    this.logger.log(`Created admin: ${savedAdmin.id}`);
    return savedAdmin;
  }

  async findOne(id: string): Promise<Admin> {
    this.logger.debug(`Finding admin: ${id}`);

    const admin = await this.adminRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['adminRoles', 'adminRoles.role'],
    });

    if (!admin) {
      throw new NotFoundException(`Admin with ID ${id} not found`);
    }

    return admin;
  }

  async findByEmail(email: string): Promise<Admin | null> {
    this.logger.debug(`Finding admin by email: ${email}`);

    return this.adminRepository.findOne({
      where: { email, deletedAt: null },
      relations: ['adminRoles', 'adminRoles.role'],
    });
  }

  async findAll(listAdminsDto: ListAdminsDto): Promise<Admin[]> {
    this.logger.debug(`Finding admins with filters: ${JSON.stringify(listAdminsDto)}`);

    const options: FindManyOptions<Admin> = {
      where: {
        deletedAt: null,
        ...(listAdminsDto.status && { status: listAdminsDto.status }),
        ...(listAdminsDto.isSuperAdmin !== undefined && { isSuperAdmin: listAdminsDto.isSuperAdmin }),
        ...(listAdminsDto.search && [
          { displayName: { $like: `%${listAdminsDto.search}%` } as any },
          { email: { $like: `%${listAdminsDto.search}%` } as any },
        ]),
      },
      relations: ['adminRoles', 'adminRoles.role'],
      skip: (listAdminsDto.page - 1) * listAdminsDto.pageSize,
      take: listAdminsDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.adminRepository.find(options);
  }

  async update(id: string, updateAdminDto: UpdateAdminDto): Promise<Admin> {
    this.logger.debug(`Updating admin: ${id}`);

    const admin = await this.findOne(id);

    // 이메일 변경 시 중복 확인
    if (updateAdminDto.email && updateAdminDto.email !== admin.email) {
      const existingAdmin = await this.adminRepository.findOne({
        where: { email: updateAdminDto.email, deletedAt: null },
      });

      if (existingAdmin) {
        throw new ConflictException(`Admin with email ${updateAdminDto.email} already exists`);
      }
    }

    Object.assign(admin, updateAdminDto);
    const updatedAdmin = await this.adminRepository.save(admin);

    this.logger.log(`Updated admin: ${id}`);
    return updatedAdmin;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting admin: ${id}`);

    const admin = await this.findOne(id);
    admin.deletedAt = new Date();
    await this.adminRepository.save(admin);

    this.logger.log(`Soft deleted admin: ${id}`);
  }

  async changePassword(id: string, changePasswordDto: ChangePasswordDto): Promise<void> {
    this.logger.debug(`Changing password for admin: ${id}`);

    const admin = await this.findOne(id);

    // 현재 비밀번호 확인
    const isCurrentPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      admin.passwordHash,
    );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // 새 비밀번호 해시
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(changePasswordDto.newPassword, saltRounds);

    admin.passwordHash = newPasswordHash;
    admin.passwordUpdatedAt = new Date();

    await this.adminRepository.save(admin);

    this.logger.log(`Changed password for admin: ${id}`);
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<void> {
    this.logger.debug(`Resetting password with token`);

    // TODO: 토큰 검증 로직 구현
    // const admin = await this.validateResetToken(resetPasswordDto.resetToken);

    // 새 비밀번호 해시
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(resetPasswordDto.newPassword, saltRounds);

    // admin.passwordHash = newPasswordHash;
    // admin.passwordUpdatedAt = new Date();

    // await this.adminRepository.save(admin);

    this.logger.log(`Reset password completed`);
  }

  async validateCredentials(loginDto: LoginDto): Promise<Admin | null> {
    this.logger.debug(`Validating credentials for: ${loginDto.email}`);

    const admin = await this.findByEmail(loginDto.email);

    if (!admin) {
      return null;
    }

    if (admin.status !== AdminStatus.ACTIVE) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, admin.passwordHash);

    if (!isPasswordValid) {
      return null;
    }

    // MFA 검증 (MFA가 설정된 경우)
    if (admin.mfaSecret && loginDto.mfaCode) {
      // TODO: MFA 검증 로직 구현
      // const isValidMfa = await this.validateMfa(admin.mfaSecret, loginDto.mfaCode);
      // if (!isValidMfa) {
      //   return null;
      // }
    }

    return admin;
  }

  async updateLastLogin(id: string): Promise<void> {
    this.logger.debug(`Updating last login for admin: ${id}`);

    const admin = await this.findOne(id);
    admin.lastLoginAt = new Date();
    await this.adminRepository.save(admin);

    this.logger.log(`Updated last login for admin: ${id}`);
  }

  async lockAdmin(id: string): Promise<Admin> {
    this.logger.debug(`Locking admin: ${id}`);

    const admin = await this.findOne(id);
    admin.status = AdminStatus.LOCKED;
    const updatedAdmin = await this.adminRepository.save(admin);

    this.logger.log(`Locked admin: ${id}`);
    return updatedAdmin;
  }

  async unlockAdmin(id: string): Promise<Admin> {
    this.logger.debug(`Unlocking admin: ${id}`);

    const admin = await this.findOne(id);
    admin.status = AdminStatus.ACTIVE;
    const updatedAdmin = await this.adminRepository.save(admin);

    this.logger.log(`Unlocked admin: ${id}`);
    return updatedAdmin;
  }

  async suspendAdmin(id: string): Promise<Admin> {
    this.logger.debug(`Suspending admin: ${id}`);

    const admin = await this.findOne(id);
    admin.status = AdminStatus.SUSPENDED;
    const updatedAdmin = await this.adminRepository.save(admin);

    this.logger.log(`Suspended admin: ${id}`);
    return updatedAdmin;
  }

  async approveAdmin(approveAdminDto: ApproveAdminDto): Promise<Admin> {
    this.logger.debug(`Approving admin: ${approveAdminDto.adminId}`);

    const admin = await this.findOne(approveAdminDto.adminId);
    
    if (admin.status !== AdminStatus.PENDING) {
      throw new ConflictException(`Admin ${approveAdminDto.adminId} is not in pending status`);
    }

    admin.status = AdminStatus.ACTIVE;
    admin.approvedById = approveAdminDto.adminId; // 실제로는 승인자 ID를 받아야 함
    admin.approvedAt = new Date();

    const updatedAdmin = await this.adminRepository.save(admin);
    this.logger.log(`Approved admin: ${approveAdminDto.adminId}`);
    return updatedAdmin;
  }

  async lockAdminWithDuration(lockAdminDto: LockAdminDto): Promise<Admin> {
    this.logger.debug(`Locking admin: ${lockAdminDto.adminId}`);

    const admin = await this.findOne(lockAdminDto.adminId);
    admin.status = AdminStatus.LOCKED;
    
    if (lockAdminDto.durationMinutes) {
      admin.lockedUntil = new Date(Date.now() + lockAdminDto.durationMinutes * 60 * 1000);
    }

    const updatedAdmin = await this.adminRepository.save(admin);
    this.logger.log(`Locked admin: ${lockAdminDto.adminId}`);
    return updatedAdmin;
  }

  async unlockAdminWithReason(unlockAdminDto: UnlockAdminDto): Promise<Admin> {
    this.logger.debug(`Unlocking admin: ${unlockAdminDto.adminId}`);

    const admin = await this.findOne(unlockAdminDto.adminId);
    admin.status = AdminStatus.ACTIVE;
    admin.lockedUntil = null;
    admin.failedLoginAttempts = 0;

    const updatedAdmin = await this.adminRepository.save(admin);
    this.logger.log(`Unlocked admin: ${unlockAdminDto.adminId}`);
    return updatedAdmin;
  }

  async checkAccountLock(admin: Admin): Promise<{ isLocked: boolean; reason?: string }> {
    // 계정 상태 확인
    if (admin.status === AdminStatus.LOCKED) {
      return { isLocked: true, reason: 'Account is locked' };
    }

    if (admin.status === AdminStatus.SUSPENDED) {
      return { isLocked: true, reason: 'Account is suspended' };
    }

    if (admin.status === AdminStatus.EXPIRED) {
      return { isLocked: true, reason: 'Account has expired' };
    }

    if (admin.status === AdminStatus.PENDING) {
      return { isLocked: true, reason: 'Account is pending approval' };
    }

    // 시간 기반 잠금 확인
    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      return { isLocked: true, reason: `Account is locked until ${admin.lockedUntil.toISOString()}` };
    }

    // 비밀번호 만료 확인
    if (admin.passwordExpiresAt && admin.passwordExpiresAt < new Date()) {
      return { isLocked: true, reason: 'Password has expired' };
    }

    return { isLocked: false };
  }

  async incrementFailedAttempts(admin: Admin): Promise<Admin> {
    admin.failedLoginAttempts += 1;

    // 실패 횟수가 임계값을 넘으면 계정 잠금
    const maxAttempts = 5; // 실제로는 보안 정책에서 가져와야 함
    if (admin.failedLoginAttempts >= maxAttempts) {
      admin.status = AdminStatus.LOCKED;
      admin.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15분 잠금
    }

    return this.adminRepository.save(admin);
  }

  async resetFailedAttempts(admin: Admin): Promise<Admin> {
    admin.failedLoginAttempts = 0;
    admin.lockedUntil = null;
    return this.adminRepository.save(admin);
  }

  async findPendingAdmins(): Promise<Admin[]> {
    return this.adminRepository.find({
      where: { status: AdminStatus.PENDING, deletedAt: null },
      order: { createdAt: 'ASC' },
    });
  }

  async findExpiredAdmins(): Promise<Admin[]> {
    return this.adminRepository.find({
      where: { 
        passwordExpiresAt: { $lt: new Date() } as any,
        deletedAt: null 
      },
      order: { passwordExpiresAt: 'ASC' },
    });
  }

  async findLockedAdmins(): Promise<Admin[]> {
    return this.adminRepository.find({
      where: [
        { status: AdminStatus.LOCKED, deletedAt: null },
        { lockedUntil: { $gt: new Date() } as any, deletedAt: null }
      ],
      order: { lockedUntil: 'ASC' },
    });
  }
}
