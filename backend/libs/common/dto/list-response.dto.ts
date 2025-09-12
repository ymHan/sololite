import { ApiProperty } from '@nestjs/swagger';
import { SuccessResponseDto, PaginationDto } from './success-response.dto';

export class ListResponseDto<T> extends SuccessResponseDto<T[]> {
  @ApiProperty({
    description: '목록 데이터',
    type: 'array',
  })
  data: T[];

  @ApiProperty({
    description: '페이지네이션 정보',
    type: PaginationDto,
  })
  pagination: PaginationDto;

  @ApiProperty({
    description: '목록 항목 수',
    example: 20,
    minimum: 0,
  })
  count: number;
}

export class ListResponseMetaDto {
  @ApiProperty({
    description: '현재 페이지 번호',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: '페이지당 항목 수',
    example: 20,
  })
  pageSize: number;

  @ApiProperty({
    description: '전체 항목 수',
    example: 100,
  })
  total: number;

  @ApiProperty({
    description: '전체 페이지 수',
    example: 5,
  })
  totalPages: number;

  @ApiProperty({
    description: '현재 페이지의 항목 수',
    example: 20,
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
