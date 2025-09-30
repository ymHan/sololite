import { Controller, Post, Body, Get, Param, UseGuards, Req } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { SessionService } from '../services/session.service';
import { JwtAuthGuard } from '@libs/auth';
import { Public, CurrentUser } from '@libs/shared';
import { Request } from 'express';

/**
 * 인증 컨트롤러
 * 
 * 사용자 인증 관련 기능을 제공하는 컨트롤러입니다.
 * - 로그인/로그아웃 처리
 * - 회원가입 처리
 * - 토큰 갱신 및 검증
 * - 사용자 프로필 조회
 * 
 * gRPC와 HTTP API 모두 지원하며, Swagger UI를 통한 API 문서화도 제공합니다.
 */

// gRPC 메시지 타입들 (proto에서 생성된 타입 사용)
interface LoginRequest {
  email: string;
  password: string;
  deviceFingerprint?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface LoginResponse {
  success: boolean;
  accessToken?: string;
  refreshToken?: string;
  user?: any;
  message?: string;
}

interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  phone?: string;
  deviceFingerprint?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface RegisterResponse {
  success: boolean;
  user?: any;
  message?: string;
}

interface RefreshTokenRequest {
  refreshToken: string;
  deviceFingerprint?: string;
}

interface RefreshTokenResponse {
  success: boolean;
  accessToken?: string;
  refreshToken?: string;
  message?: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
  ) {}

  // gRPC 메서드들
  @GrpcMethod('AuthService', 'Login')
  async login(data: LoginRequest): Promise<LoginResponse> {
    try {
      const result = await this.authService.login(
        data.email,
        data.password,
        data.deviceFingerprint,
        data.ipAddress,
        data.userAgent,
      );

      return {
        success: true,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: result.user,
      };
    } catch (error) {
      return {
        success: false,
        message: (error as Error).message,
      };
    }
  }

  @GrpcMethod('AuthService', 'Register')
  async register(data: RegisterRequest): Promise<RegisterResponse> {
    try {
      const user = await this.authService.register(
        data.email,
        data.password,
        data.name,
        data.phone,
        data.deviceFingerprint,
        data.ipAddress,
        data.userAgent,
      );

      return {
        success: true,
        user,
      };
    } catch (error) {
      return {
        success: false,
        message: (error as Error).message,
      };
    }
  }

  @GrpcMethod('AuthService', 'RefreshToken')
  async refreshToken(data: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    try {
      const result = await this.authService.refreshToken(data.refreshToken, data.deviceFingerprint);

      return {
        success: true,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      };
    } catch (error) {
      return {
        success: false,
        message: (error as Error).message,
      };
    }
  }

  @GrpcMethod('AuthService', 'Logout')
  async logout(data: { refreshToken: string }): Promise<{ success: boolean; message?: string }> {
    try {
      await this.authService.logout(data.refreshToken);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: (error as Error).message,
      };
    }
  }

  @GrpcMethod('AuthService', 'ValidateToken')
  async validateToken(data: {
    token: string;
  }): Promise<{ valid: boolean; user?: any; message?: string }> {
    try {
      const user = await this.authService.validateToken(data.token);
      return {
        valid: true,
        user,
      };
    } catch (error) {
      return {
        valid: false,
        message: (error as Error).message,
      };
    }
  }

  // HTTP 엔드포인트들 (Swagger UI용)
  @Post('login')
  @Public()
  async httpLogin(@Body() loginData: LoginRequest): Promise<LoginResponse> {
    return this.login(loginData);
  }

  @Post('register')
  @Public()
  async httpRegister(@Body() registerData: RegisterRequest): Promise<RegisterResponse> {
    return this.register(registerData);
  }

  @Post('refresh')
  async httpRefreshToken(@Body() refreshData: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    return this.refreshToken(refreshData);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async httpLogout(
    @Body() logoutData: { refreshToken: string },
  ): Promise<{ success: boolean; message?: string }> {
    return this.logout(logoutData);
  }

  @Get('validate/:token')
  async httpValidateToken(
    @Param('token') token: string,
  ): Promise<{ valid: boolean; user?: any; message?: string }> {
    return this.validateToken({ token });
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser() user: any): Promise<{ user: any }> {
    return { user };
  }
}
