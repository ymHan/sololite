import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 공통 응답 DTO
 */
export class CommonResponseDto<T = any> {
  @ApiProperty({ 
    description: '요청 성공 여부',
    example: true 
  })
  success: boolean;

  @ApiPropertyOptional({ 
    description: '응답 메시지',
    example: '요청이 성공적으로 처리되었습니다.' 
  })
  message?: string;

  @ApiPropertyOptional({ 
    description: '응답 데이터',
    example: {} 
  })
  data?: T;

  @ApiProperty({ 
    description: '응답 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  timestamp: string;

  @ApiPropertyOptional({ 
    description: '요청 ID (디버깅용)',
    example: 'req-123456789' 
  })
  requestId?: string;
}

/**
 * 에러 응답 DTO
 */
export class ErrorResponseDto {
  @ApiProperty({ 
    description: '요청 성공 여부',
    example: false 
  })
  success: boolean;

  @ApiProperty({ 
    description: '에러 메시지',
    example: '요청 처리 중 오류가 발생했습니다.' 
  })
  error: string;

  @ApiProperty({ 
    description: '에러 코드',
    example: 'INTERNAL_SERVER_ERROR' 
  })
  errorCode: string;

  @ApiProperty({ 
    description: '응답 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  timestamp: string;

  @ApiPropertyOptional({ 
    description: '요청 ID (디버깅용)',
    example: 'req-123456789' 
  })
  requestId?: string;

  @ApiPropertyOptional({ 
    description: '추가 에러 정보',
    example: {} 
  })
  details?: any;
}

/**
 * 페이지네이션 메타데이터 DTO
 */
export class PaginationMetaDto {
  @ApiProperty({ 
    description: '현재 페이지',
    example: 1 
  })
  page: number;

  @ApiProperty({ 
    description: '페이지당 항목 수',
    example: 10 
  })
  limit: number;

  @ApiProperty({ 
    description: '전체 항목 수',
    example: 100 
  })
  total: number;

  @ApiProperty({ 
    description: '전체 페이지 수',
    example: 10 
  })
  totalPages: number;

  @ApiProperty({ 
    description: '다음 페이지 존재 여부',
    example: true 
  })
  hasNext: boolean;

  @ApiProperty({ 
    description: '이전 페이지 존재 여부',
    example: false 
  })
  hasPrev: boolean;
}

/**
 * 페이지네이션 응답 DTO
 */
export class PaginatedResponseDto<T = any> {
  @ApiProperty({ 
    description: '요청 성공 여부',
    example: true 
  })
  success: boolean;

  @ApiPropertyOptional({ 
    description: '응답 메시지',
    example: '데이터를 성공적으로 조회했습니다.' 
  })
  message?: string;

  @ApiProperty({ 
    description: '데이터 목록',
    type: 'array',
    example: [] 
  })
  data: T[];

  @ApiProperty({ 
    description: '페이지네이션 메타데이터',
    type: PaginationMetaDto 
  })
  meta: PaginationMetaDto;

  @ApiProperty({ 
    description: '응답 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  timestamp: string;

  @ApiPropertyOptional({ 
    description: '요청 ID (디버깅용)',
    example: 'req-123456789' 
  })
  requestId?: string;
}

/**
 * ID 파라미터 DTO
 */
export class IdParamDto {
  @ApiProperty({ 
    description: '리소스 ID',
    example: 'uuid-string' 
  })
  id: string;
}

/**
 * 페이지네이션 쿼리 DTO
 */
export class PaginationQueryDto {
  @ApiPropertyOptional({ 
    description: '페이지 번호 (1부터 시작)',
    example: 1,
    minimum: 1,
    default: 1 
  })
  page?: number = 1;

  @ApiPropertyOptional({ 
    description: '페이지당 항목 수',
    example: 10,
    minimum: 1,
    maximum: 100,
    default: 10 
  })
  limit?: number = 10;

  @ApiPropertyOptional({ 
    description: '정렬 필드',
    example: 'createdAt' 
  })
  sortBy?: string;

  @ApiPropertyOptional({ 
    description: '정렬 방향 (asc, desc)',
    example: 'desc',
    enum: ['asc', 'desc'] 
  })
  sortOrder?: 'asc' | 'desc' = 'desc';
}

/**
 * 검색 쿼리 DTO
 */
export class SearchQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ 
    description: '검색 키워드',
    example: '검색어' 
  })
  search?: string;

  @ApiPropertyOptional({ 
    description: '검색 필드',
    example: 'name,description' 
  })
  searchFields?: string;
}

/**
 * 날짜 범위 쿼리 DTO
 */
export class DateRangeQueryDto {
  @ApiPropertyOptional({ 
    description: '시작 날짜',
    example: '2024-01-01',
    format: 'date' 
  })
  startDate?: string;

  @ApiPropertyOptional({ 
    description: '종료 날짜',
    example: '2024-12-31',
    format: 'date' 
  })
  endDate?: string;
}

/**
 * 상태 필터 DTO
 */
export class StatusFilterDto {
  @ApiPropertyOptional({ 
    description: '상태 필터',
    example: 'active',
    enum: ['active', 'inactive', 'pending', 'suspended'] 
  })
  status?: string;
}

/**
 * 헬스체크 응답 DTO
 */
export class HealthCheckDto {
  @ApiProperty({ 
    description: '서비스 상태',
    example: 'ok',
    enum: ['ok', 'error', 'warning'] 
  })
  status: 'ok' | 'error' | 'warning';

  @ApiProperty({ 
    description: '서비스 이름',
    example: 'api-gateway' 
  })
  service: string;

  @ApiProperty({ 
    description: '서비스 버전',
    example: '1.0.0' 
  })
  version: string;

  @ApiProperty({ 
    description: '응답 시간',
    example: '2024-01-01T00:00:00.000Z' 
  })
  timestamp: string;

  @ApiPropertyOptional({ 
    description: '추가 정보',
    example: {} 
  })
  details?: any;
}
