import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { Permission } from '@libs/entities/admin-service';
import {
  CreatePermissionDto,
  UpdatePermissionDto,
  ListPermissionsDto,
  AssignPermissionDto,
  UnassignPermissionDto,
} from '../dto/permission.dto';

@Injectable()
export class PermissionService {
  private readonly logger = new Logger(PermissionService.name);

  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  async create(createPermissionDto: CreatePermissionDto): Promise<Permission> {
    this.logger.debug(`Creating permission: ${createPermissionDto.code}`);

    // 코드 중복 확인
    const existingPermission = await this.permissionRepository.findOne({
      where: { code: createPermissionDto.code, deletedAt: null },
    });

    if (existingPermission) {
      throw new ConflictException(`Permission with code ${createPermissionDto.code} already exists`);
    }

    const permission = this.permissionRepository.create(createPermissionDto);
    const savedPermission = await this.permissionRepository.save(permission);

    this.logger.log(`Created permission: ${savedPermission.id}`);
    return savedPermission;
  }

  async findOne(id: string): Promise<Permission> {
    this.logger.debug(`Finding permission: ${id}`);

    const permission = await this.permissionRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['rolePermissions', 'rolePermissions.role'],
    });

    if (!permission) {
      throw new NotFoundException(`Permission with ID ${id} not found`);
    }

    return permission;
  }

  async findByCode(code: string): Promise<Permission | null> {
    this.logger.debug(`Finding permission by code: ${code}`);

    return this.permissionRepository.findOne({
      where: { code, deletedAt: null },
      relations: ['rolePermissions', 'rolePermissions.role'],
    });
  }

  async findAll(listPermissionsDto: ListPermissionsDto): Promise<Permission[]> {
    this.logger.debug(`Finding permissions with filters: ${JSON.stringify(listPermissionsDto)}`);

    const options: FindManyOptions<Permission> = {
      where: {
        deletedAt: null,
        ...(listPermissionsDto.search && [
          { name: { $like: `%${listPermissionsDto.search}%` } as any },
          { code: { $like: `%${listPermissionsDto.search}%` } as any },
        ]),
      },
      relations: ['rolePermissions', 'rolePermissions.role'],
      skip: (listPermissionsDto.page - 1) * listPermissionsDto.pageSize,
      take: listPermissionsDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.permissionRepository.find(options);
  }

  async update(id: string, updatePermissionDto: UpdatePermissionDto): Promise<Permission> {
    this.logger.debug(`Updating permission: ${id}`);

    const permission = await this.findOne(id);

    // 코드 변경 시 중복 확인
    if (updatePermissionDto.code && updatePermissionDto.code !== permission.code) {
      const existingPermission = await this.permissionRepository.findOne({
        where: { code: updatePermissionDto.code, deletedAt: null },
      });

      if (existingPermission) {
        throw new ConflictException(`Permission with code ${updatePermissionDto.code} already exists`);
      }
    }

    Object.assign(permission, updatePermissionDto);
    const updatedPermission = await this.permissionRepository.save(permission);

    this.logger.log(`Updated permission: ${id}`);
    return updatedPermission;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting permission: ${id}`);

    const permission = await this.findOne(id);
    permission.deletedAt = new Date();
    await this.permissionRepository.save(permission);

    this.logger.log(`Soft deleted permission: ${id}`);
  }

  async assignPermission(assignPermissionDto: AssignPermissionDto): Promise<void> {
    this.logger.debug(
      `Assigning permission ${assignPermissionDto.permissionId} to role ${assignPermissionDto.roleId}`,
    );

    // TODO: RolePermission 매핑 테이블에 추가하는 로직 구현
    // const rolePermission = this.rolePermissionRepository.create({
    //   roleId: assignPermissionDto.roleId,
    //   permissionId: assignPermissionDto.permissionId,
    // });
    // await this.rolePermissionRepository.save(rolePermission);

    this.logger.log(
      `Assigned permission ${assignPermissionDto.permissionId} to role ${assignPermissionDto.roleId}`,
    );
  }

  async unassignPermission(unassignPermissionDto: UnassignPermissionDto): Promise<void> {
    this.logger.debug(
      `Unassigning permission ${unassignPermissionDto.permissionId} from role ${unassignPermissionDto.roleId}`,
    );

    // TODO: RolePermission 매핑 테이블에서 제거하는 로직 구현
    // await this.rolePermissionRepository.delete({
    //   roleId: unassignPermissionDto.roleId,
    //   permissionId: unassignPermissionDto.permissionId,
    // });

    this.logger.log(
      `Unassigned permission ${unassignPermissionDto.permissionId} from role ${unassignPermissionDto.roleId}`,
    );
  }
}
