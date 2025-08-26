import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin, AdminStatus } from '../entities';
import { CreateAdminDto, UpdateAdminDto, LoginAdminDto } from '../dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Admin)
    private readonly adminRepository: Repository<Admin>,
  ) {}

  async create(createAdminDto: CreateAdminDto): Promise<Admin> {
    // 이메일 중복 확인
    const existingAdmin = await this.adminRepository.findOne({
      where: { email: createAdminDto.email },
      withDeleted: true,
    });

    if (existingAdmin) {
      throw new ConflictException('이미 존재하는 이메일입니다.');
    }

    // 비밀번호 해시화
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(createAdminDto.password, saltRounds);

    const admin = this.adminRepository.create({
      ...createAdminDto,
      passwordHash,
      passwordAlgo: 'bcrypt',
      passwordUpdatedAt: new Date(),
    });

    return this.adminRepository.save(admin);
  }

  async findAll(): Promise<Admin[]> {
    return this.adminRepository.find({
      where: { deletedAt: null },
      relations: ['adminRoles', 'adminRoles.role'],
    });
  }

  async findOne(id: string): Promise<Admin> {
    const admin = await this.adminRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['adminRoles', 'adminRoles.role'],
    });

    if (!admin) {
      throw new NotFoundException('관리자를 찾을 수 없습니다.');
    }

    return admin;
  }

  async findByEmail(email: string): Promise<Admin | null> {
    return this.adminRepository.findOne({
      where: { email, deletedAt: null },
      relations: ['adminRoles', 'adminRoles.role'],
    });
  }

  async update(id: string, updateAdminDto: UpdateAdminDto): Promise<Admin> {
    const admin = await this.findOne(id);

    // 이메일 변경 시 중복 확인
    if (updateAdminDto.email && updateAdminDto.email !== admin.email) {
      const existingAdmin = await this.adminRepository.findOne({
        where: { email: updateAdminDto.email, deletedAt: null },
      });

      if (existingAdmin) {
        throw new ConflictException('이미 존재하는 이메일입니다.');
      }
    }

    Object.assign(admin, updateAdminDto);
    return this.adminRepository.save(admin);
  }

  async remove(id: string): Promise<void> {
    const admin = await this.findOne(id);
    await this.adminRepository.softDelete(id);
  }

  async login(loginAdminDto: LoginAdminDto): Promise<Admin> {
    const admin = await this.findByEmail(loginAdminDto.email);
    if (!admin) {
      throw new BadRequestException('이메일 또는 비밀번호가 올바르지 않습니다.');
    }

    if (admin.status !== AdminStatus.ACTIVE) {
      throw new BadRequestException('계정이 비활성화되어 있습니다.');
    }

    // 비밀번호 확인
    const isPasswordValid = await bcrypt.compare(loginAdminDto.password, admin.passwordHash);
    if (!isPasswordValid) {
      throw new BadRequestException('이메일 또는 비밀번호가 올바르지 않습니다.');
    }

    // MFA 확인 (MFA가 설정된 경우)
    if (admin.mfaSecret && !loginAdminDto.mfaCode) {
      throw new BadRequestException('MFA 코드가 필요합니다.');
    }

    if (admin.mfaSecret && loginAdminDto.mfaCode) {
      // TODO: MFA 코드 검증 로직 구현
      // const isValidMfa = await this.validateMfaCode(admin.mfaSecret, loginAdminDto.mfaCode);
      // if (!isValidMfa) {
      //   throw new BadRequestException('MFA 코드가 올바르지 않습니다.');
      // }
    }

    // 마지막 로그인 시간 업데이트
    admin.lastLoginAt = new Date();
    await this.adminRepository.save(admin);

    return admin;
  }

  async changePassword(id: string, oldPassword: string, newPassword: string): Promise<void> {
    const admin = await this.findOne(id);

    // 기존 비밀번호 확인
    const isOldPasswordValid = await bcrypt.compare(oldPassword, admin.passwordHash);
    if (!isOldPasswordValid) {
      throw new BadRequestException('기존 비밀번호가 올바르지 않습니다.');
    }

    // 새 비밀번호 해시화
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    admin.passwordHash = newPasswordHash;
    admin.passwordUpdatedAt = new Date();
    await this.adminRepository.save(admin);
  }

  async updateStatus(id: string, status: AdminStatus): Promise<Admin> {
    const admin = await this.findOne(id);
    admin.status = status;
    return this.adminRepository.save(admin);
  }
}
