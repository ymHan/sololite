import { SetMetadata } from '@nestjs/common';

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
export const Permissions = (...permissions: string[]) => SetMetadata('permissions', permissions);
export const RequireSuperAdmin = () => SetMetadata('requireSuperAdmin', true);
export const Public = () => SetMetadata('isPublic', true);
export const AdminOnly = () => SetMetadata('roles', ['admin']);
export const SuperAdminOnly = () => SetMetadata('requireSuperAdmin', true);
