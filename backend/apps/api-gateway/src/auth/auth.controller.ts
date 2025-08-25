import { Controller, Post, Get, Body, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Public } from '../guards/partner-auth.guard';

export interface PartnerLoginDto {
  authCode: string;
}

export interface AdminLoginDto {
  email: string;
  password: string;
}

export interface AdminRefreshDto {
  refreshToken: string;
}

export interface AdminLogoutDto {
  refreshToken: string;
}

export interface PartnerAuthResult {
  partner: any;
  apiKey: any;
  accessToken: string;
}

export interface AdminAuthResult {
  admin: any;
  accessToken: string;
  refreshToken: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('partner/login')
  @Public()
  @ApiOperation({ summary: '파트너 로그인', description: '파트너 인증코드로 로그인하여 JWT 토큰을 발급받습니다.' })
  @ApiResponse({ status: 200, description: '로그인 성공', type: PartnerAuthResult })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @HttpCode(HttpStatus.OK)
  async partnerLogin(@Body() body: PartnerLoginDto, @Req() req: any): Promise<PartnerAuthResult> {
    const authCode = body.authCode || req.headers['x-partner-auth-code'] as string;
    if (!authCode) {
      throw new Error('Authentication code is required');
    }

    // 요청 정보 수집
    const requestInfo = {
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      timestamp: new Date(),
    };

    await this.authService.recordAuthCodeUsage(authCode, requestInfo);
    return await this.authService.authenticatePartner(authCode);
  }

  @Post('admin/login')
  @Public()
  @ApiOperation({ summary: '관리자 로그인', description: '관리자 이메일/비밀번호로 로그인하여 JWT 토큰을 발급받습니다.' })
  @ApiResponse({ status: 200, description: '로그인 성공', type: AdminAuthResult })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @HttpCode(HttpStatus.OK)
  async adminLogin(@Body() body: AdminLoginDto, @Req() req: any): Promise<AdminAuthResult> {
    const { email, password } = body;
    
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    // 요청 정보 수집
    const requestInfo = {
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      timestamp: new Date(),
    };

    return await this.authService.authenticateAdmin(email, password, requestInfo);
  }

  @Post('admin/refresh')
  @Public()
  @ApiOperation({ summary: '관리자 토큰 갱신', description: '리프레시 토큰으로 새로운 액세스 토큰을 발급받습니다.' })
  @ApiResponse({ status: 200, description: '토큰 갱신 성공', type: AdminAuthResult })
  @ApiResponse({ status: 401, description: '토큰 갱신 실패' })
  @HttpCode(HttpStatus.OK)
  async adminRefreshToken(@Body() body: AdminRefreshDto): Promise<AdminAuthResult> {
    const { refreshToken } = body;
    
    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    // 리프레시 토큰 검증
    const admin = await this.authService.validateAdminRefreshToken(refreshToken);
    
    // 새로운 토큰 발급
    const payload = {
      type: 'admin',
      adminId: admin.id,
      email: admin.email,
      displayName: admin.displayName,
      isSuperAdmin: admin.isSuperAdmin,
      roles: admin.roles?.map(role => role.name) || [],
      permissions: admin.roles?.flatMap(role => role.permissions?.map(p => p.name) || []) || [],
    };

    const accessToken = this.authService['jwtService'].sign(payload, { expiresIn: '1h' });
    const newRefreshToken = this.authService['jwtService'].sign({ ...payload, type: 'refresh' }, { expiresIn: '7d' });

    // 기존 세션 업데이트
    await this.authService['adminSessionRepo'].update(
      { adminId: admin.id, refreshToken },
      { refreshToken: newRefreshToken, updatedAt: new Date() }
    );

    return {
      admin,
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  @Post('admin/logout')
  @Public()
  @ApiOperation({ summary: '관리자 로그아웃', description: '관리자 로그아웃을 수행합니다.' })
  @ApiResponse({ status: 200, description: '로그아웃 성공' })
  @HttpCode(HttpStatus.OK)
  async adminLogout(@Body() body: AdminLogoutDto, @Req() req: any): Promise<{ message: string }> {
    const { refreshToken } = body;
    
    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    // JWT에서 adminId 추출
    const payload = this.authService['jwtService'].verify(refreshToken);
    const adminId = payload.adminId;

    await this.authService.logoutAdmin(adminId, refreshToken);
    
    return { message: 'Logout successful' };
  }

  @Post('partner/validate')
  @Public()
  @ApiOperation({ summary: '파트너 인증코드 검증', description: '파트너 인증코드의 유효성을 검증합니다.' })
  @ApiResponse({ status: 200, description: '검증 결과 반환' })
  @HttpCode(HttpStatus.OK)
  async validatePartnerCode(@Body() body: PartnerLoginDto): Promise<{ isValid: boolean; message?: string }> {
    const { authCode } = body;
    
    if (!authCode) {
      return { isValid: false, message: 'Authentication code is required' };
    }

    const result = await this.authService.validateAuthCode(authCode);
    return {
      isValid: result.isValid,
      message: result.error || 'Valid authentication code',
    };
  }

  @Get('partner/profile')
  @Public()
  @ApiOperation({ summary: '파트너 프로필 조회', description: '현재 인증된 파트너의 프로필을 조회합니다.' })
  @ApiResponse({ status: 200, description: '파트너 프로필 반환' })
  @ApiResponse({ status: 401, description: '인증 필요' })
  @ApiBearerAuth('JWT-auth')
  @UseGuards()
  async getPartnerProfile(@Req() req: any) {
    // JWT 토큰에서 파트너 정보 추출
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      throw new Error('JWT token is required');
    }

    const partner = await this.authService.validatePartnerToken(token);
    return {
      id: partner.id,
      name: partner.name,
      email: partner.email,
      status: partner.status,
      permissions: partner.permissions,
    };
  }

  @Get('admin/profile')
  @Public()
  @ApiOperation({ summary: '관리자 프로필 조회', description: '현재 인증된 관리자의 프로필을 조회합니다.' })
  @ApiResponse({ status: 200, description: '관리자 프로필 반환' })
  @ApiResponse({ status: 401, description: '인증 필요' })
  @ApiBearerAuth('JWT-auth')
  @UseGuards()
  async getAdminProfile(@Req() req: any) {
    // JWT 토큰에서 관리자 정보 추출
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      throw new Error('JWT token is required');
    }

    const admin = await this.authService.validateAdminToken(token);
    return {
      id: admin.id,
      email: admin.email,
      displayName: admin.displayName,
      isSuperAdmin: admin.isSuperAdmin,
      status: admin.status,
      roles: admin.roles?.map(role => ({
        id: role.id,
        name: role.name,
        permissions: role.permissions?.map(p => p.name) || [],
      })) || [],
    };
  }

  @Post('token/verify')
  @Public()
  @ApiOperation({ summary: '토큰 검증', description: 'JWT 토큰의 유효성을 검증합니다.' })
  @ApiResponse({ status: 200, description: '토큰 검증 결과 반환' })
  @HttpCode(HttpStatus.OK)
  async verifyToken(@Body() body: { token: string }): Promise<{ isValid: boolean; payload?: any; error?: string }> {
    const { token } = body;
    
    if (!token) {
      return { isValid: false, error: 'Token is required' };
    }

    try {
      const payload = await this.authService.validateToken(token);
      return { isValid: true, payload };
    } catch (error) {
      return { isValid: false, error: error.message };
    }
  }

  @Get('health')
  @Public()
  @ApiOperation({ summary: '서비스 상태 확인', description: '인증 서비스의 상태를 확인합니다.' })
  @ApiResponse({ status: 200, description: '서비스 정상 동작' })
  async health() {
    return {
      status: 'ok',
      service: 'auth-service',
      timestamp: new Date().toISOString(),
    };
  }
}
