import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateRoleDto {
  @IsString()
  @MinLength(1)
  code: string;

  @IsString()
  @MinLength(1)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  code?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class ListRolesDto {
  page: number = 1;
  pageSize: number = 20;

  @IsOptional()
  @IsString()
  search?: string;
}

export class AssignRoleDto {
  @IsString()
  adminId: string;

  @IsString()
  roleId: string;
}

export class UnassignRoleDto {
  @IsString()
  adminId: string;

  @IsString()
  roleId: string;
}
