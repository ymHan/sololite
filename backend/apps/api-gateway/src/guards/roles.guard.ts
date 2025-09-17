import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from './auth.guard';

export const ROLES_KEY = 'roles';
export const PERMISSIONS_KEY = 'permissions';
export const REQUIRE_SUPER_ADMIN_KEY = 'requireSuperAdmin';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requireSuperAdmin = this.reflector.getAllAndOverride<boolean>(REQUIRE_SUPER_ADMIN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles && !requiredPermissions && !requireSuperAdmin) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: AuthenticatedUser = request.user;

    if (!user) {
      this.logger.warn('No user found in request context');
      throw new ForbiddenException('User context not found');
    }

    // Check super admin requirement
    if (requireSuperAdmin && !user.isSuperAdmin) {
      this.logger.warn(`Super admin access required, but user ${user.email} is not super admin`);
      throw new ForbiddenException('Super admin access required');
    }

    // Check role requirements
    if (requiredRoles && requiredRoles.length > 0) {
      const hasRequiredRole = requiredRoles.some(role => user.roles.includes(role));
      if (!hasRequiredRole) {
        this.logger.warn(`Required roles: ${requiredRoles.join(', ')}, user roles: ${user.roles.join(', ')}`);
        throw new ForbiddenException(`Required roles: ${requiredRoles.join(', ')}`);
      }
    }

    // Check permission requirements
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasRequiredPermission = requiredPermissions.some(permission => 
        user.permissions.includes(permission)
      );
      if (!hasRequiredPermission) {
        this.logger.warn(`Required permissions: ${requiredPermissions.join(', ')}, user permissions: ${user.permissions.join(', ')}`);
        throw new ForbiddenException(`Required permissions: ${requiredPermissions.join(', ')}`);
      }
    }

    this.logger.debug(`User ${user.email} authorized successfully`);
    return true;
  }
}
