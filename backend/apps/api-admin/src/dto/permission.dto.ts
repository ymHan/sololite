import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreatePermissionDto {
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

export class UpdatePermissionDto {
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

export class ListPermissionsDto {
  page: number = 1;
  pageSize: number = 20;

  @IsOptional()
  @IsString()
  search?: string;
}

export class AssignPermissionDto {
  @IsString()
  roleId: string;

  @IsString()
  permissionId: string;
}

export class UnassignPermissionDto {
  @IsString()
  roleId: string;

  @IsString()
  permissionId: string;
}
