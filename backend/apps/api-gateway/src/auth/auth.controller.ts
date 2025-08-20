import { Controller, Post, Get, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ClientGrpc } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { GRPC_AUTH } from '@libs/grpc/tokens';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private authService: any;

  constructor(
    @Inject(GRPC_AUTH) private readonly authClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.authService = this.authClient.getService<any>('AuthService');
  }

  @Post('login')
  @ApiOperation({ summary: '로그인', description: '사용자 로그인을 수행합니다.' })
  @ApiResponse({ status: 200, description: '로그인이 성공했습니다.' })
  @ApiResponse({ status: 401, description: '인증에 실패했습니다.' })
  async login(@Body() loginDto: any) {
    return this.authService.login(loginDto);
  }

  @Post('register')
  @ApiOperation({ summary: '회원가입', description: '새로운 사용자를 등록합니다.' })
  @ApiResponse({ status: 201, description: '회원가입이 성공했습니다.' })
  @ApiResponse({ status: 400, description: '잘못된 요청입니다.' })
  async register(@Body() registerDto: any) {
    return this.authService.register(registerDto);
  }

  @Post('refresh')
  @ApiOperation({ summary: '토큰 갱신', description: '액세스 토큰을 갱신합니다.' })
  @ApiResponse({ status: 200, description: '토큰이 성공적으로 갱신되었습니다.' })
  @ApiResponse({ status: 401, description: '리프레시 토큰이 유효하지 않습니다.' })
  async refreshToken(@Body() refreshDto: any) {
    return this.authService.refreshToken(refreshDto);
  }

  @Post('logout')
  @ApiOperation({ summary: '로그아웃', description: '사용자 로그아웃을 수행합니다.' })
  @ApiResponse({ status: 200, description: '로그아웃이 성공했습니다.' })
  async logout(@Body() logoutDto: any) {
    return this.authService.logout(logoutDto);
  }

  @Get('profile')
  @ApiOperation({ summary: '프로필 조회', description: '현재 로그인한 사용자의 프로필을 조회합니다.' })
  @ApiResponse({ status: 200, description: '사용자 프로필을 반환합니다.' })
  @ApiResponse({ status: 401, description: '인증이 필요합니다.' })
  @ApiBearerAuth('JWT-auth')
  async getProfile(@Req() req: any) {
    // JWT 토큰에서 사용자 ID 추출
    const userId = req.user?.id;
    return this.authService.getProfile({ id: userId });
  }

  @Post('change-password')
  @ApiOperation({ summary: '비밀번호 변경', description: '사용자 비밀번호를 변경합니다.' })
  @ApiResponse({ status: 200, description: '비밀번호가 성공적으로 변경되었습니다.' })
  @ApiResponse({ status: 400, description: '잘못된 요청입니다.' })
  @ApiBearerAuth('JWT-auth')
  async changePassword(@Body() changePasswordDto: any, @Req() req: any) {
    const userId = req.user?.id;
    return this.authService.changePassword({ userId, ...changePasswordDto });
  }

  @Post('forgot-password')
  @ApiOperation({ summary: '비밀번호 찾기', description: '비밀번호 재설정 이메일을 발송합니다.' })
  @ApiResponse({ status: 200, description: '비밀번호 재설정 이메일이 발송되었습니다.' })
  async forgotPassword(@Body() forgotPasswordDto: any) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('reset-password')
  @ApiOperation({ summary: '비밀번호 재설정', description: '비밀번호를 재설정합니다.' })
  @ApiResponse({ status: 200, description: '비밀번호가 성공적으로 재설정되었습니다.' })
  async resetPassword(@Body() resetPasswordDto: any) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @Post('verify-email')
  @ApiOperation({ summary: '이메일 인증', description: '이메일 인증을 수행합니다.' })
  @ApiResponse({ status: 200, description: '이메일이 성공적으로 인증되었습니다.' })
  async verifyEmail(@Body() verifyEmailDto: any) {
    return this.authService.verifyEmail(verifyEmailDto);
  }

  @Post('resend-verification')
  @ApiOperation({ summary: '인증 이메일 재발송', description: '인증 이메일을 재발송합니다.' })
  @ApiResponse({ status: 200, description: '인증 이메일이 재발송되었습니다.' })
  async resendVerification(@Body() resendVerificationDto: any) {
    return this.authService.resendVerification(resendVerificationDto);
  }

  @Post('enable-2fa')
  @ApiOperation({ summary: '2FA 활성화', description: '2단계 인증을 활성화합니다.' })
  @ApiResponse({ status: 200, description: '2FA가 성공적으로 활성화되었습니다.' })
  @ApiBearerAuth('JWT-auth')
  async enable2FA(@Body() enable2FADto: any, @Req() req: any) {
    const userId = req.user?.id;
    return this.authService.enable2FA({ userId, ...enable2FADto });
  }

  @Post('verify-2fa')
  @ApiOperation({ summary: '2FA 인증', description: '2단계 인증 코드를 검증합니다.' })
  @ApiResponse({ status: 200, description: '2FA 인증이 성공했습니다.' })
  async verify2FA(@Body() verify2FADto: any) {
    return this.authService.verify2FA(verify2FADto);
  }
}
