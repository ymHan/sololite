import { getCorrelationId } from '../logger/request-context';
import { SuccessResponseDto } from '../dto/success-response.dto';

export class ResponseUtil {
  /**
   * 성공 응답을 생성합니다.
   */
  static success<T>(
    data: T,
    message?: string,
    pagination?: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    },
  ): SuccessResponseDto<T> {
    return {
      success: true,
      message: message || '요청이 성공적으로 처리되었습니다',
      data,
      correlationId: getCorrelationId() || '',
      timestamp: new Date().toISOString(),
      ...(pagination && { 
        pagination: {
          ...pagination,
          currentPageItems: pagination.pageSize,
          hasNext: pagination.page < pagination.totalPages,
          hasPrevious: pagination.page > 1,
        }
      }),
    };
  }

  /**
   * 페이지네이션 정보를 계산합니다.
   */
  static calculatePagination(
    page: number,
    pageSize: number,
    total: number,
    currentPageItems?: number,
  ): {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    currentPageItems: number;
    hasNext: boolean;
    hasPrevious: boolean;
  } {
    const totalPages = Math.ceil(total / pageSize);
    const currentItems = currentPageItems || Math.min(pageSize, total - (page - 1) * pageSize);
    
    return {
      page,
      pageSize,
      total,
      totalPages,
      currentPageItems: currentItems,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    };
  }

  /**
   * 목록 응답을 생성합니다.
   */
  static list<T>(
    items: T[],
    page: number,
    pageSize: number,
    total: number,
    message?: string,
  ): SuccessResponseDto<T[]> {
    const pagination = this.calculatePagination(page, pageSize, total, items.length);
    
    return this.success(items, message || '목록을 성공적으로 조회했습니다', pagination);
  }

  /**
   * 단일 항목 응답을 생성합니다.
   */
  static item<T>(item: T, message?: string): SuccessResponseDto<T> {
    return this.success(item, message || '데이터를 성공적으로 조회했습니다');
  }

  /**
   * 생성 응답을 생성합니다.
   */
  static created<T>(item: T, message?: string): SuccessResponseDto<T> {
    return this.success(item, message || '데이터를 성공적으로 생성했습니다');
  }

  /**
   * 수정 응답을 생성합니다.
   */
  static updated<T>(item: T, message?: string): SuccessResponseDto<T> {
    return this.success(item, message || '데이터를 성공적으로 수정했습니다');
  }

  /**
   * 삭제 응답을 생성합니다.
   */
  static deleted(message?: string): SuccessResponseDto<null> {
    return this.success(null, message || '데이터를 성공적으로 삭제했습니다');
  }
}
