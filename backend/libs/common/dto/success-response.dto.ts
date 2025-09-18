import { ApiProperty } from '@nestjs/swagger';

export class PaginationDto {
  @ApiProperty({
    description: '현재 페이지 번호',
    example: 1,
    minimum: 1,
  })
  page: number;

  @ApiProperty({
    description: '페이지당 항목 수',
    example: 20,
    minimum: 1,
    maximum: 100,
  })
  pageSize: number;

  @ApiProperty({
    description: '전체 항목 수',
    example: 100,
    minimum: 0,
  })
  total: number;

  @ApiProperty({
    description: '전체 페이지 수',
    example: 5,
    minimum: 0,
  })
  totalPages: number;

  @ApiProperty({
    description: '현재 페이지의 항목 수',
    example: 20,
    minimum: 0,
  })
  currentPageItems: number;

  @ApiProperty({
    description: '다음 페이지 존재 여부',
    example: true,
  })
  hasNext: boolean;

  @ApiProperty({
    description: '이전 페이지 존재 여부',
    example: false,
  })
  hasPrevious: boolean;
}

export class SuccessResponseDto<T = any> {
  @ApiProperty({
    description: '성공 여부',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: '응답 메시지',
    example: '요청이 성공적으로 처리되었습니다',
  })
  message: string;

  @ApiProperty({
    description: '응답 데이터',
  })
  data: T;

  @ApiProperty({
    description: '요청 추적 ID',
    example: 'req_123456789',
  })
  correlationId: string;

  @ApiProperty({
    description: '응답 시간',
    example: '2024-01-01T00:00:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: '페이지네이션 정보 (목록 응답시)',
    type: PaginationDto,
    required: false,
  })
  pagination?: PaginationDto;
}
