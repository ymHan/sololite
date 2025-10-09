import { Controller, Get, HttpStatus, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

/**
 * 헬스체크 컨트롤러
 * 
 * 인증 서비스의 상태를 확인하는 간단한 헬스체크 엔드포인트를 제공합니다.
 * 로드밸런서나 모니터링 시스템에서 서비스 가용성을 확인하는 용도로 사용됩니다.
 */
@ApiTags('헬스체크 (Health)')
@Controller('health')
export class HealthController {
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Auth 서비스 Health Check',
    description: `Auth 서비스의 가용 상태를 확인합니다.
    
**용도:**
- 로드밸런서 헬스체크
- 모니터링 시스템 상태 확인
- 서비스 디스커버리

**응답:**
- 항상 200 OK 반환 (서비스가 살아있으면)
- 타임스탬프 포함`
  })
  @ApiResponse({ 
    status: 200, 
    description: '서비스 정상',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Auth Service is healthy' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'auth-service' }
      }
    }
  })
  async healthCheck() {
    return {
      success: true,
      message: 'Auth Service is healthy',
      timestamp: new Date().toISOString(),
      service: 'auth-service',
    };
  }
}