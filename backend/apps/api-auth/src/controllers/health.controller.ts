import { Controller, Get, HttpStatus, HttpCode } from '@nestjs/common';

/**
 * 헬스체크 컨트롤러
 * 
 * 인증 서비스의 상태를 확인하는 간단한 헬스체크 엔드포인트를 제공합니다.
 * 로드밸런서나 모니터링 시스템에서 서비스 가용성을 확인하는 용도로 사용됩니다.
 */
@Controller('health')
export class HealthController {
  @Get()
  @HttpCode(HttpStatus.OK)
  async healthCheck() {
    return {
      success: true,
      message: 'Auth Service is healthy',
      timestamp: new Date().toISOString(),
      service: 'auth-service',
    };
  }
}