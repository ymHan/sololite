import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { Role } from '@libs/entities/admin-service';
import {
  CreateRoleDto,
  UpdateRoleDto,
  ListRolesDto,
  AssignRoleDto,
  UnassignRoleDto,
} from '../dto/role.dto';

@Injectable()
export class RoleService {
  private readonly logger = new Logger(RoleService.name);

  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
  ) {}

  async create(createRoleDto: CreateRoleDto): Promise<Role> {
    this.logger.debug(`Creating role: ${createRoleDto.code}`);

    // 코드 중복 확인
    const existingRole = await this.roleRepository.findOne({
      where: { code: createRoleDto.code, deletedAt: null },
    });

    if (existingRole) {
      throw new ConflictException(`Role with code ${createRoleDto.code} already exists`);
    }

    const role = this.roleRepository.create(createRoleDto);
    const savedRole = await this.roleRepository.save(role);

    this.logger.log(`Created role: ${savedRole.id}`);
    return savedRole;
  }

  async findOne(id: string): Promise<Role> {
    this.logger.debug(`Finding role: ${id}`);

    const role = await this.roleRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return role;
  }

  async findByCode(code: string): Promise<Role | null> {
    this.logger.debug(`Finding role by code: ${code}`);

    return this.roleRepository.findOne({
      where: { code, deletedAt: null },
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });
  }

  async findAll(listRolesDto: ListRolesDto): Promise<Role[]> {
    this.logger.debug(`Finding roles with filters: ${JSON.stringify(listRolesDto)}`);

    const options: FindManyOptions<Role> = {
      where: {
        deletedAt: null,
        ...(listRolesDto.search && [
          { name: { $like: `%${listRolesDto.search}%` } as any },
          { code: { $like: `%${listRolesDto.search}%` } as any },
        ]),
      },
      relations: ['rolePermissions', 'rolePermissions.permission'],
      skip: (listRolesDto.page - 1) * listRolesDto.pageSize,
      take: listRolesDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.roleRepository.find(options);
  }

  async update(id: string, updateRoleDto: UpdateRoleDto): Promise<Role> {
    this.logger.debug(`Updating role: ${id}`);

    const role = await this.findOne(id);

    // 코드 변경 시 중복 확인
    if (updateRoleDto.code && updateRoleDto.code !== role.code) {
      const existingRole = await this.roleRepository.findOne({
        where: { code: updateRoleDto.code, deletedAt: null },
      });

      if (existingRole) {
        throw new ConflictException(`Role with code ${updateRoleDto.code} already exists`);
      }
    }

    Object.assign(role, updateRoleDto);
    const updatedRole = await this.roleRepository.save(role);

    this.logger.log(`Updated role: ${id}`);
    return updatedRole;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting role: ${id}`);

    const role = await this.findOne(id);
    role.deletedAt = new Date();
    await this.roleRepository.save(role);

    this.logger.log(`Soft deleted role: ${id}`);
  }

  async assignRole(assignRoleDto: AssignRoleDto): Promise<void> {
    this.logger.debug(`Assigning role ${assignRoleDto.roleId} to admin ${assignRoleDto.adminId}`);

    // TODO: AdminRole 매핑 테이블에 추가하는 로직 구현
    // const adminRole = this.adminRoleRepository.create({
    //   adminId: assignRoleDto.adminId,
    //   roleId: assignRoleDto.roleId,
    // });
    // await this.adminRoleRepository.save(adminRole);

    this.logger.log(`Assigned role ${assignRoleDto.roleId} to admin ${assignRoleDto.adminId}`);
  }

  async unassignRole(unassignRoleDto: UnassignRoleDto): Promise<void> {
    this.logger.debug(`Unassigning role ${unassignRoleDto.roleId} from admin ${unassignRoleDto.adminId}`);

    // TODO: AdminRole 매핑 테이블에서 제거하는 로직 구현
    // await this.adminRoleRepository.delete({
    //   adminId: unassignRoleDto.adminId,
    //   roleId: unassignRoleDto.roleId,
    // });

    this.logger.log(`Unassigned role ${unassignRoleDto.roleId} from admin ${unassignRoleDto.adminId}`);
  }
}
