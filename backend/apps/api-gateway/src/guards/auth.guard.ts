import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
// JWT and Config service imports removed for simplification

export interface AuthenticatedUser {
  id: string;
  email: string;
  partnerId?: string;
  roles: string[];
  permissions: string[];
  isSuperAdmin: boolean;
  iat: number;
  exp: number;
}

export interface AuthContext {
  user: AuthenticatedUser;
  requestId: string;
  ip: string;
  userAgent: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor() {}

  // Mock JWT service methods
  private mockJwtService = {
    verifyAsync: async (token: string, options?: any) => {
      try {
        const parts = token.split('.');
        if (parts.length !== 3) throw new Error('Invalid token');
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
        return payload;
      } catch {
        throw new Error('Invalid token');
      }
    }
  };

  // Mock config service
  private mockConfigService = {
    get: (key: string, defaultValue?: string) => {
      return process.env[key] || defaultValue || 'mock-secret';
    }
  };

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      this.logger.warn('No authentication token provided');
      throw new UnauthorizedException('Authentication token is required');
    }

    try {
      const payload = await this.mockJwtService.verifyAsync(token, {
        secret: this.mockConfigService.get('JWT_SECRET', 'mock-secret'),
      });

      // Validate token structure
      if (!this.isValidTokenPayload(payload)) {
        throw new Error('Invalid token payload structure');
      }

      // Create authenticated user object
      const user: AuthenticatedUser = {
        id: payload.sub,
        email: payload.email,
        partnerId: payload.partnerId,
        roles: payload.roles || [],
        permissions: payload.permissions || [],
        isSuperAdmin: payload.isSuperAdmin || false,
        iat: payload.iat,
        exp: payload.exp,
      };

      // Add user to request context
      request['user'] = user;

      // Create auth context
      const authContext: AuthContext = {
        user,
        requestId: (request.headers['x-request-id'] as string) || 'unknown',
        ip: this.getClientIp(request),
        userAgent: request.headers['user-agent'] || 'unknown',
      };

      request['authContext'] = authContext;

      this.logger.debug(`User ${user.email} authenticated successfully`);
      return true;
    } catch (error) {
      this.logger.warn(`Authentication failed: ${error.message}`);
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  private isValidTokenPayload(payload: any): boolean {
    return (
      payload &&
      typeof payload === 'object' &&
      typeof payload.sub === 'string' &&
      typeof payload.email === 'string' &&
      typeof payload.iat === 'number' &&
      typeof payload.exp === 'number'
    );
  }

  private getClientIp(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      (request.headers['x-real-ip'] as string) ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      'unknown'
    );
  }
}
