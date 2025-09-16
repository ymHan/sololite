import { ApiProperty } from '@nestjs/swagger';

export class ValidationErrorDetailDto {
  @ApiProperty({
    description: '검증 실패 필드명',
    example: 'email',
  })
  field: string;

  @ApiProperty({
    description: '검증 실패 값',
    example: 'invalid-email',
  })
  value: any;

  @ApiProperty({
    description: '검증 실패 메시지',
    example: '유효한 이메일 주소를 입력해주세요',
  })
  message: string;

  @ApiProperty({
    description: '검증 실패 제약 조건',
    example: 'isEmail',
  })
  constraint: string;
}

export class ValidationErrorResponseDto {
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
    example: '/api/users',
  })
  path: string;

  @ApiProperty({
    description: 'HTTP 메서드',
    example: 'POST',
  })
  method: string;

  @ApiProperty({
    description: '에러 메시지',
    example: '입력 데이터 검증에 실패했습니다',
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
    description: '검증 실패 상세 정보',
    type: [ValidationErrorDetailDto],
  })
  details: ValidationErrorDetailDto[];
}
