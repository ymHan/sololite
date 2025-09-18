import { HttpException, HttpStatus } from '@nestjs/common';

export class AdminNotFoundException extends HttpException {
  constructor(adminId: string) {
    super(`Admin with ID ${adminId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class AdminAlreadyExistsException extends HttpException {
  constructor(email: string) {
    super(`Admin with email ${email} already exists`, HttpStatus.CONFLICT);
  }
}

export class AdminAccountLockedException extends HttpException {
  constructor(reason: string) {
    super(`Account is locked: ${reason}`, HttpStatus.FORBIDDEN);
  }
}

export class AdminAccountPendingException extends HttpException {
  constructor() {
    super('Account is pending approval', HttpStatus.FORBIDDEN);
  }
}

export class AdminAccountSuspendedException extends HttpException {
  constructor() {
    super('Account is suspended', HttpStatus.FORBIDDEN);
  }
}

export class AdminAccountExpiredException extends HttpException {
  constructor() {
    super('Account has expired', HttpStatus.FORBIDDEN);
  }
}

export class AdminPasswordExpiredException extends HttpException {
  constructor() {
    super('Password has expired', HttpStatus.FORBIDDEN);
  }
}

export class AdminInvalidCredentialsException extends HttpException {
  constructor() {
    super('Invalid credentials', HttpStatus.UNAUTHORIZED);
  }
}

export class AdminTooManyAttemptsException extends HttpException {
  constructor(lockoutDuration: number) {
    super(
      `Too many failed attempts. Account locked for ${lockoutDuration} minutes`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

export class AdminMfaRequiredException extends HttpException {
  constructor() {
    super('MFA verification required', HttpStatus.UNAUTHORIZED);
  }
}

export class AdminMfaInvalidException extends HttpException {
  constructor() {
    super('Invalid MFA code', HttpStatus.UNAUTHORIZED);
  }
}

export class AdminIpBlockedException extends HttpException {
  constructor(ipAddress: string, reason?: string) {
    super(
      `IP ${ipAddress} is blocked${reason ? `: ${reason}` : ''}`,
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminSessionExpiredException extends HttpException {
  constructor() {
    super('Session has expired', HttpStatus.UNAUTHORIZED);
  }
}

export class AdminSessionLimitExceededException extends HttpException {
  constructor(maxSessions: number) {
    super(
      `Maximum session limit (${maxSessions}) exceeded`,
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminInsufficientPermissionsException extends HttpException {
  constructor(requiredPermission: string) {
    super(
      `Insufficient permissions. Required: ${requiredPermission}`,
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminInvalidRoleException extends HttpException {
  constructor(roleId: string) {
    super(`Invalid role ID: ${roleId}`, HttpStatus.BAD_REQUEST);
  }
}

export class AdminInvalidPermissionException extends HttpException {
  constructor(permissionId: string) {
    super(`Invalid permission ID: ${permissionId}`, HttpStatus.BAD_REQUEST);
  }
}

export class AdminApiKeyExpiredException extends HttpException {
  constructor() {
    super('API key has expired', HttpStatus.FORBIDDEN);
  }
}

export class AdminApiKeyInvalidException extends HttpException {
  constructor() {
    super('Invalid API key', HttpStatus.UNAUTHORIZED);
  }
}

export class AdminApiKeyScopeException extends HttpException {
  constructor(requiredScope: string) {
    super(
      `API key lacks required scope: ${requiredScope}`,
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminPasswordTooWeakException extends HttpException {
  constructor(errors: string[]) {
    super(
      `Password does not meet requirements: ${errors.join(', ')}`,
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminPasswordReuseException extends HttpException {
  constructor() {
    super('Cannot reuse recent passwords', HttpStatus.BAD_REQUEST);
  }
}

export class AdminSecurityPolicyNotFoundException extends HttpException {
  constructor(policyName: string) {
    super(`Security policy not found: ${policyName}`, HttpStatus.NOT_FOUND);
  }
}

export class AdminSecurityPolicyConflictException extends HttpException {
  constructor(policyName: string) {
    super(
      `Security policy already exists: ${policyName}`,
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminIpAccessControlNotFoundException extends HttpException {
  constructor(ipAddress: string) {
    super(`IP access control not found: ${ipAddress}`, HttpStatus.NOT_FOUND);
  }
}

export class AdminIpAccessControlConflictException extends HttpException {
  constructor(ipAddress: string) {
    super(
      `IP access control already exists: ${ipAddress}`,
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminInvalidIpAddressException extends HttpException {
  constructor(ipAddress: string) {
    super(`Invalid IP address format: ${ipAddress}`, HttpStatus.BAD_REQUEST);
  }
}

export class AdminRateLimitExceededException extends HttpException {
  constructor(limit: number, window: string) {
    super(
      `Rate limit exceeded: ${limit} requests per ${window}`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

export class AdminAuditLogNotFoundException extends HttpException {
  constructor(logId: string) {
    super(`Audit log not found: ${logId}`, HttpStatus.NOT_FOUND);
  }
}

export class AdminSystemRoleProtectedException extends HttpException {
  constructor(roleName: string) {
    super(
      `System role '${roleName}' is protected and cannot be modified`,
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminSystemPermissionProtectedException extends HttpException {
  constructor(permissionName: string) {
    super(
      `System permission '${permissionName}' is protected and cannot be modified`,
      HttpStatus.FORBIDDEN,
    );
  }
}
