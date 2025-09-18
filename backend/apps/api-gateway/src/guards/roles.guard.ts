import { Injectable, CanActivate, ExecutionContext, Logger } from '@nestjs/common';
// Reflector import removed for simplification

export const ROLES_KEY = 'roles';
export const PERMISSIONS_KEY = 'permissions';
export const REQUIRE_SUPER_ADMIN_KEY = 'requireSuperAdmin';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor() {}

  canActivate(_context: ExecutionContext): boolean {
    // Mock role check for now - always return true
    return true;
  }
}
