import { Controller, Post, Body, Get, Param, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GrpcMethod } from '@nestjs/microservices';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { SessionService } from '../services/session.service';
import { JwtAuthGuard } from '@libs/auth';
import { Public, CurrentUser } from '@libs/shared';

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
  user?: unknown;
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
  user?: unknown;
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

@ApiTags('인증 (Authentication)')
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
  }): Promise<{ valid: boolean; user?: unknown; message?: string }> {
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
  @ApiOperation({
    summary: '사용자 로그인',
    description: `이메일과 비밀번호를 사용하여 사용자 인증을 수행합니다.
    
**주요 기능:**
- 이메일/비밀번호 검증
- JWT Access Token 및 Refresh Token 발급
- 디바이스 지문을 통한 세션 관리
- IP 주소 및 User Agent 기록

**보안:**
- bcrypt를 이용한 비밀번호 검증
- 로그인 시도 횟수 제한 (5회 실패 시 계정 잠금)
- JWT 토큰은 15분, Refresh Token은 7일 유효

**응답:**
- 성공 시: accessToken, refreshToken, user 정보 반환
- 실패 시: 에러 메시지 반환`,
  })
  @ApiBody({
    description: '로그인 요청 데이터',
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          example: 'user@example.com',
          description: '사용자 이메일 주소',
        },
        password: {
          type: 'string',
          format: 'password',
          example: 'SecurePass123!',
          description: '사용자 비밀번호 (최소 8자, 대소문자+숫자+특수문자)',
        },
        deviceFingerprint: {
          type: 'string',
          example: 'fp_1234567890abcdef',
          description: '디바이스 고유 식별자 (선택)',
        },
        ipAddress: {
          type: 'string',
          example: '192.168.1.100',
          description: '클라이언트 IP 주소 (선택)',
        },
        userAgent: {
          type: 'string',
          example: 'Mozilla/5.0...',
          description: '브라우저 User Agent (선택)',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '로그인 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        accessToken: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: 'JWT Access Token (15분 유효)',
        },
        refreshToken: {
          type: 'string',
          example: 'refresh_1234567890abcdef...',
          description: 'Refresh Token (7일 유효)',
        },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
            email: { type: 'string', example: 'user@example.com' },
            name: { type: 'string', example: '홍길동' },
            roles: { type: 'array', items: { type: 'string' }, example: ['user'] },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증 실패 (이메일 또는 비밀번호 오류)' })
  @ApiResponse({ status: 423, description: '계정 잠김 (로그인 시도 5회 초과)' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async httpLogin(@Body() loginData: LoginRequest): Promise<LoginResponse> {
    // HTTP 엔드포인트는 에러를 throw해야 하므로 authService를 직접 호출
    const result = await this.authService.login(
      loginData.email,
      loginData.password,
      loginData.deviceFingerprint,
      loginData.ipAddress,
      loginData.userAgent,
    );

    return {
      success: true,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user,
    };
  }

  @Post('register')
  @Public()
  @ApiOperation({
    summary: '사용자 회원가입',
    description: `새로운 사용자 계정을 생성합니다.
    
**주요 기능:**
- 이메일 중복 확인
- 비밀번호 암호화 (bcrypt, salt rounds: 10)
- 기본 사용자 역할(USER) 자동 할당
- 회원가입 감사 로그 기록

**비밀번호 요구사항:**
- 최소 8자 이상
- 대문자, 소문자, 숫자, 특수문자 포함

**응답:**
- 성공 시: 생성된 사용자 정보 반환 (비밀번호 제외)
- 실패 시: 에러 메시지 반환`,
  })
  @ApiBody({
    description: '회원가입 요청 데이터',
    schema: {
      type: 'object',
      required: ['email', 'password', 'name'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          example: 'newuser@example.com',
          description: '사용자 이메일 (고유값, 로그인 ID로 사용)',
        },
        password: {
          type: 'string',
          format: 'password',
          example: 'SecurePass123!',
          description: '비밀번호 (최소 8자, 복잡도 검증)',
        },
        name: { type: 'string', example: '홍길동', description: '사용자 이름' },
        phone: {
          type: 'string',
          example: '010-1234-5678',
          description: '전화번호 (선택, 형식: 000-0000-0000)',
        },
        deviceFingerprint: {
          type: 'string',
          example: 'fp_abc123...',
          description: '디바이스 지문 (선택)',
        },
        ipAddress: { type: 'string', example: '192.168.1.100', description: 'IP 주소 (선택)' },
        userAgent: { type: 'string', example: 'Mozilla/5.0...', description: 'User Agent (선택)' },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: '회원가입 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
            email: { type: 'string', example: 'newuser@example.com' },
            name: { type: 'string', example: '홍길동' },
            phone: { type: 'string', example: '010-1234-5678' },
            isActive: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 요청 (이메일 형식 오류, 비밀번호 복잡도 미달)' })
  @ApiResponse({ status: 409, description: '이메일 중복 (이미 존재하는 계정)' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async httpRegister(@Body() registerData: RegisterRequest): Promise<RegisterResponse> {
    // HTTP 엔드포인트는 에러를 throw해야 하므로 authService를 직접 호출
    const user = await this.authService.register(
      registerData.email,
      registerData.password,
      registerData.name,
      registerData.phone,
      registerData.deviceFingerprint,
      registerData.ipAddress,
      registerData.userAgent,
    );

    return {
      success: true,
      user,
    };
  }

  @Post('refresh')
  @Public()
  @ApiOperation({
    summary: 'Access Token 갱신',
    description: `Refresh Token을 사용하여 새로운 Access Token을 발급받습니다.
    
**사용 시나리오:**
- Access Token 만료 시 (15분 후)
- 로그아웃 없이 인증 상태 유지
- 디바이스 변경 감지 및 보안 검증

**토큰 정책:**
- Access Token: 15분 유효
- Refresh Token: 7일 유효, 1회 사용 후 새로 발급 (rotation)

**보안:**
- Refresh Token은 암호화되어 DB에 저장
- 디바이스 지문 검증 (선택)
- 재사용 감지 시 관련 세션 모두 무효화`,
  })
  @ApiBody({
    description: 'Refresh Token 요청 데이터',
    schema: {
      type: 'object',
      required: ['refreshToken'],
      properties: {
        refreshToken: {
          type: 'string',
          example: 'refresh_1234567890abcdef...',
          description: '기존 Refresh Token',
        },
        deviceFingerprint: {
          type: 'string',
          example: 'fp_abc123...',
          description: '디바이스 지문 (선택, 보안 강화)',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Token 갱신 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        accessToken: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: '새 Access Token',
        },
        refreshToken: {
          type: 'string',
          example: 'refresh_new_token...',
          description: '새 Refresh Token (Token Rotation)',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Refresh Token 무효 (만료 또는 이미 사용됨)' })
  @ApiResponse({ status: 403, description: '디바이스 지문 불일치 (의심스러운 활동)' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async httpRefreshToken(@Body() refreshData: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    // HTTP 엔드포인트는 에러를 throw해야 하므로 authService를 직접 호출
    const result = await this.authService.refreshToken(
      refreshData.refreshToken,
      refreshData.deviceFingerprint,
    );

    return {
      success: true,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '로그아웃',
    description: `현재 세션을 종료하고 Refresh Token을 무효화합니다.
    
**주요 기능:**
- Refresh Token 무효화
- 사용자 세션 종료
- 감사 로그 기록 (로그아웃 이벤트)

**보안:**
- JWT Access Token 필요 (Authorization 헤더)
- Refresh Token은 재사용 불가능

**참고:**
- Access Token은 서버에서 무효화할 수 없으므로, 만료 시까지 유효합니다
- 클라이언트는 로그아웃 후 즉시 토큰을 삭제해야 합니다`,
  })
  @ApiBody({
    description: '로그아웃 요청 데이터',
    schema: {
      type: 'object',
      required: ['refreshToken'],
      properties: {
        refreshToken: {
          type: 'string',
          example: 'refresh_1234567890abcdef...',
          description: '현재 Refresh Token',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '로그아웃 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Logged out successfully' },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증 실패 (유효하지 않은 Access Token)' })
  @ApiResponse({ status: 404, description: 'Refresh Token을 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async httpLogout(
    @Body() logoutData: { refreshToken: string },
  ): Promise<{ success: boolean; message?: string }> {
    return this.logout(logoutData);
  }

  @Get('validate/:token')
  @Public()
  @ApiOperation({
    summary: 'JWT Token 검증',
    description: `JWT Access Token의 유효성을 검증하고 사용자 정보를 반환합니다.
    
**사용 시나리오:**
- 마이크로서비스 간 사용자 인증 검증
- API Gateway에서의 요청 검증
- 프론트엔드에서 토큰 유효성 확인

**검증 항목:**
- JWT 서명 검증
- 토큰 만료 시간 확인
- 사용자 존재 여부 확인
- 계정 활성화 상태 확인

**응답:**
- 유효한 토큰: user 정보와 함께 valid: true 반환
- 무효한 토큰: valid: false 및 에러 메시지 반환`,
  })
  @ApiParam({
    name: 'token',
    description: 'JWT Access Token (Bearer 접두사 없이)',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  @ApiResponse({
    status: 200,
    description: 'Token 검증 완료 (유효/무효 모두 200 반환)',
    schema: {
      type: 'object',
      properties: {
        valid: { type: 'boolean', example: true, description: '토큰 유효 여부' },
        user: {
          type: 'object',
          description: '토큰이 유효한 경우 사용자 정보',
          properties: {
            id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
            email: { type: 'string', example: 'user@example.com' },
            name: { type: 'string', example: '홍길동' },
            roles: { type: 'array', items: { type: 'string' }, example: ['user'] },
          },
        },
        message: {
          type: 'string',
          example: 'Token expired',
          description: '에러 메시지 (무효한 경우)',
        },
      },
    },
  })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async httpValidateToken(
    @Param('token') token: string,
  ): Promise<{ valid: boolean; user?: unknown; message?: string }> {
    return this.validateToken({ token });
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '내 프로필 조회',
    description: `인증된 사용자의 프로필 정보를 조회합니다.
    
**인증 요구사항:**
- Authorization 헤더에 Bearer Token 필요
- 유효한 JWT Access Token

**응답 정보:**
- 사용자 기본 정보 (ID, 이메일, 이름)
- 역할 및 권한 정보
- 계정 상태 정보

**보안:**
- 본인 정보만 조회 가능
- 비밀번호는 응답에 포함되지 않음`,
  })
  @ApiResponse({
    status: 200,
    description: '프로필 조회 성공',
    schema: {
      type: 'object',
      properties: {
        user: {
          type: 'object',
          properties: {
            id: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
            email: { type: 'string', example: 'user@example.com' },
            name: { type: 'string', example: '홍길동' },
            phone: { type: 'string', example: '010-1234-5678' },
            roles: { type: 'array', items: { type: 'string' }, example: ['user', 'premium'] },
            isActive: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
            lastLoginAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증 실패 (토큰 없음 또는 만료됨)' })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없음 (삭제된 계정)' })
  @ApiResponse({ status: 500, description: '서버 내부 오류' })
  async getProfile(@CurrentUser() user: unknown): Promise<{ user: unknown }> {
    return { user };
  }
}
