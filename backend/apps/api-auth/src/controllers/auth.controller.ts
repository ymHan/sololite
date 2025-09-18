import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor() {}

  // =====================================================================
  // 인증
  // =====================================================================

  @GrpcMethod('AuthService', 'Login')
  async login(request: any): Promise<any> {
    this.logger.debug(`Login attempt for: ${request.email}`);

    try {
      // 간단한 Mock 로그인 로직
      if (request.email === 'admin@sololite.com' && request.password === 'admin123!') {
        const mockUser = {
          id: 'user-123',
          email: request.email,
          display_name: 'Admin User',
          roles: ['admin', 'super-admin'],
          permissions: ['read', 'write', 'delete'],
          status: 'active',
          is_system: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        return {
          accessToken: 'mock-access-token-' + Date.now(),
          refreshToken: 'mock-refresh-token-' + Date.now(),
          expiresIn: 3600,
          user: mockUser,
          sessionId: 'session-' + Date.now(),
        };
      } else {
        throw new Error('Invalid credentials');
      }
    } catch (error) {
      this.logger.error(`Failed login attempt for ${request.email}: ${error.message}`);
      throw error;
    }
  }

}
