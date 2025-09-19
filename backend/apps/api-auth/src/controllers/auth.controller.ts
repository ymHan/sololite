import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { SessionService } from '../services/session.service';

@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
  ) {}

  // =====================================================================
  // 인증
  // =====================================================================

  @GrpcMethod('AuthService', 'Login')
  async login(request: any): Promise<any> {
    this.logger.debug(`Login attempt for: ${request.email}`);

    try {
      return await this.authService.login(request);
    } catch (error) {
      this.logger.error(`Failed login attempt for ${request.email}: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'CreateUser')
  async createUser(request: any): Promise<any> {
    this.logger.debug(`Creating user: ${request.email}`);
    
    try {
      return await this.userService.createUser(request);
    } catch (error) {
      this.logger.error(`Failed to create user ${request.email}: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'GetUser')
  async getUser(request: any): Promise<any> {
    this.logger.debug(`Getting user: ${request.id}`);
    
    try {
      return await this.userService.getUser(request.id);
    } catch (error) {
      this.logger.error(`Failed to get user ${request.id}: ${error.message}`);
      throw error;
    }
  }

  @GrpcMethod('AuthService', 'Logout')
  async logout(request: any): Promise<any> {
    this.logger.debug(`Logout request for session`);
    
    try {
      return await this.authService.logout(request);
    } catch (error) {
      this.logger.error(`Failed logout: ${error.message}`);
      throw error;
    }
  }

}
