import { ApiProperty } from '@nestjs/swagger';

export class RateLimitErrorResponseDto {
  @ApiProperty({
    description: 'HTTP 상태 코드',
    example: 429,
  })
  statusCode: number;

  @ApiProperty({
    description: '에러 발생 시간',
    example: '2024-01-01T00:00:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: '요청 경로',
    example: '/api/users',
  })
  path: string;

  @ApiProperty({
    description: 'HTTP 메서드',
    example: 'GET',
  })
  method: string;

  @ApiProperty({
    description: '에러 메시지',
    example: '요청 한도를 초과했습니다',
  })
  message: string;

  @ApiProperty({
    description: '에러 타입',
    example: 'Too Many Requests',
  })
  error: string;

  @ApiProperty({
    description: '요청 추적 ID',
    example: 'req_123456789',
  })
  correlationId: string;

  @ApiProperty({
    description: '재시도 가능 시간 (초)',
    example: 60,
  })
  retryAfter: number;

  @ApiProperty({
    description: '허용된 요청 한도',
    example: 100,
  })
  limit: number;

  @ApiProperty({
    description: '남은 요청 수',
    example: 0,
  })
  remaining: number;
}
