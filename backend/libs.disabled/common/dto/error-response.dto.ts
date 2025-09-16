import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({
    description: 'HTTP 상태 코드',
    example: 400,
  })
  statusCode: number;

  @ApiProperty({
    description: '에러 발생 시간',
    example: '2024-01-01T00:00:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: '요청 경로',
    example: '/api/users/123',
  })
  path: string;

  @ApiProperty({
    description: 'HTTP 메서드',
    example: 'GET',
  })
  method: string;

  @ApiProperty({
    description: '에러 메시지',
    example: '사용자를 찾을 수 없습니다',
  })
  message: string;

  @ApiProperty({
    description: '에러 타입',
    example: 'Bad Request',
  })
  error: string;

  @ApiProperty({
    description: '요청 추적 ID',
    example: 'req_123456789',
  })
  correlationId: string;

  @ApiProperty({
    description: '추가 에러 정보',
    example: { field: 'email', value: 'invalid-email' },
    required: false,
  })
  details?: any;
}
