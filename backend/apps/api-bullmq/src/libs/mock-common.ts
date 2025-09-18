// Mock @libs/common for api-bullmq
export class DatabaseModule {}
export class CommonLoggerModule {}
export class AuthModule {}
export class AppConfigModule {}

// Mock utils
export class ResponseUtil {
  static success(data: any, message?: string) {
    return { success: true, data, message };
  }

  static created(data: any, message?: string) {
    return { success: true, data, message };
  }

  static list(data: any[], offset: number, limit: number, total: number) {
    return {
      success: true,
      data,
      pagination: {
        offset,
        limit,
        total,
        hasMore: offset + limit < total,
      },
    };
  }
  
  static error(message: string, code?: string) {
    return { success: false, message, code };
  }
}

// Mock rate limiting
export function RateLimit(options: any) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    return descriptor;
  };
}

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

export const RateLimitOptions = {
  LENIENT: { windowMs: 60000, max: 1000 },
  DEFAULT: { windowMs: 60000, max: 100 },
  STANDARD: { windowMs: 60000, max: 50 },
  STRICT: { windowMs: 60000, max: 10 },
} as const;

// Mock pagination utilities
export function normOffset(offset: any, defaultOffset = 0): number {
  const parsed = parseInt(offset, 10);
  return isNaN(parsed) || parsed < 0 ? defaultOffset : parsed;
}

export function normLimit(limit: any, defaultLimit = 10, maxLimit = 100): number {
  const parsed = parseInt(limit, 10);
  if (isNaN(parsed) || parsed < 0) return defaultLimit;
  return Math.min(parsed, maxLimit);
}

// Mock filters and interceptors
export class AllExceptionsFilter {
  catch(exception: any, host: any) {
    // Mock implementation
  }
}

export class RequestIdMiddleware {
  use(req: any, res: any, next: any) {
    next();
  }
}

export class LoggingInterceptor {
  intercept(context: any, next: any) {
    return next.handle();
  }
}

// Mock guards
export class ApiKeyGuard {
  canActivate(context: any) {
    return true;
  }
}

export class JwtAuthGuard {
  canActivate(context: any) {
    return true;
  }
}

// Mock decorators
export function CurrentUser() {
  return function (target: any, propertyKey: string, parameterIndex: number) {
    // Mock implementation
  };
}

export interface UserPayload {
  id: string;
  email: string;
  roles: string[];
}

// Mock bootstrap utility
export function bootstrapApp(app: any, options: any) {
  return app.listen(options.defaultPort || 3000);
}
