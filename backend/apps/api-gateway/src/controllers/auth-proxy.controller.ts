import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';

@ApiTags('auth')
@Controller('api/auth')
export class AuthProxyController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: '사용자 회원가입',
    description: '새로운 사용자 계정을 생성합니다. 이메일과 비밀번호가 필요합니다.'
  })
  @ApiResponse({ 
    status: 201, 
    description: '회원가입 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: '회원가입이 완료되었습니다.' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid-string' },
            email: { type: 'string', example: 'user@example.com' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: '잘못된 요청 - 필수 필드 누락 또는 형식 오류',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '이메일 형식이 올바르지 않습니다.' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  @ApiResponse({ 
    status: 409, 
    description: '이미 존재하는 이메일',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: '이미 존재하는 이메일입니다.' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
        password: { type: 'string', example: 'password123' },
        name: { type: 'string', example: '홍길동' },
        phone: { type: 'string', example: '010-1234-5678' },
      },
      required: ['email', 'password', 'name'],
    },
  })
  async register(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/register', 'POST', body);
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
        password: { type: 'string', example: 'password123' },
      },
      required: ['email', 'password'],
    },
  })
  async login(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/login', 'POST', body);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/refresh', 'POST', body);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() body: any, @Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/logout', 'POST', body);
  }

  @Get('profile')
  async getProfile(@Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/profile', 'GET');
  }

  @Get('validate')
  async validateToken(@Headers() headers: Record<string, string>) {
    return this.gatewayService.proxyRequest('auth', '/auth/validate', 'GET');
  }

  @Get('sessions')
  async getUserSessions(
    @Headers() headers: Record<string, string>,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const queryParams = new URLSearchParams();
    if (limit) queryParams.append('limit', limit.toString());
    if (offset) queryParams.append('offset', offset.toString());

    const path = `/auth/sessions${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return this.gatewayService.proxyRequest('auth', path, 'GET');
  }

  @Post('sessions/:sessionId/invalidate')
  async invalidateSession(
    @Param('sessionId') sessionId: string,
    @Headers() headers: Record<string, string>,
  ) {
    return this.gatewayService.proxyRequest(
      'auth',
      `/auth/sessions/${sessionId}/invalidate`,
      'POST',
    );
  }
}
