import { 
  Controller, 
  Post, 
  Get, 
  Body, 
  Headers, 
  HttpCode, 
  HttpStatus,
  Param,
  Query
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery
} from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';

@ApiTags('auth')
@Controller('api/auth')
export class AuthProxyController {
  constructor(private gatewayService: GatewayService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '사용자 회원가입' })
  @ApiResponse({ status: 201, description: '회원가입 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 409, description: '이미 존재하는 이메일' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
        password: { type: 'string', example: 'password123' },
        name: { type: 'string', example: '홍길동' },
        phone: { type: 'string', example: '010-1234-5678' }
      },
      required: ['email', 'password', 'name']
    }
  })
  async register(
    @Body() body: any,
    @Headers() headers: Record<string, string>
  ) {
    return this.gatewayService.proxyAuthRequest('/auth/register', 'POST', body, headers);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '사용자 로그인' })
  @ApiResponse({ status: 200, description: '로그인 성공' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
        password: { type: 'string', example: 'password123' }
      },
      required: ['email', 'password']
    }
  })
  async login(
    @Body() body: any,
    @Headers() headers: Record<string, string>
  ) {
    return this.gatewayService.proxyAuthRequest('/auth/login', 'POST', body, headers);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Body() body: any,
    @Headers() headers: Record<string, string>
  ) {
    return this.gatewayService.proxyAuthRequest('/auth/refresh', 'POST', body, headers);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Body() body: any,
    @Headers() headers: Record<string, string>
  ) {
    return this.gatewayService.proxyAuthRequest('/auth/logout', 'POST', body, headers);
  }

  @Get('profile')
  async getProfile(
    @Headers() headers: Record<string, string>
  ) {
    return this.gatewayService.proxyAuthRequest('/auth/profile', 'GET', undefined, headers);
  }

  @Get('validate')
  async validateToken(
    @Headers() headers: Record<string, string>
  ) {
    return this.gatewayService.proxyAuthRequest('/auth/validate', 'GET', undefined, headers);
  }

  @Get('sessions')
  async getUserSessions(
    @Headers() headers: Record<string, string>,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number
  ) {
    const queryParams = new URLSearchParams();
    if (limit) queryParams.append('limit', limit.toString());
    if (offset) queryParams.append('offset', offset.toString());
    
    const path = `/auth/sessions${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyAuthRequest(path, 'GET', undefined, headers);
  }

  @Post('sessions/:sessionId/invalidate')
  async invalidateSession(
    @Param('sessionId') sessionId: string,
    @Headers() headers: Record<string, string>
  ) {
    return this.gatewayService.proxyAuthRequest(`/auth/sessions/${sessionId}/invalidate`, 'POST', undefined, headers);
  }
}
