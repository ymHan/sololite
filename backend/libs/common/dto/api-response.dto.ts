import { applyDecorators, Type } from '@nestjs/common';
import { ApiResponse, ApiResponseOptions } from '@nestjs/swagger';
import { SuccessResponseDto } from './success-response.dto';
import { ErrorResponseDto } from './error-response.dto';
import { ValidationErrorResponseDto } from './validation-error.dto';

export interface ApiResponseOptionsExtended extends ApiResponseOptions {
  successType?: Type<any>;
  successDescription?: string;
  errorDescription?: string;
  validationErrorDescription?: string;
}

/**
 * 표준 API 응답 데코레이터
 * 성공, 에러, 검증 에러 응답을 자동으로 생성합니다.
 */
export function ApiStandardResponse(options: ApiResponseOptionsExtended = {}) {
  const {
    successType,
    successDescription = '요청이 성공적으로 처리되었습니다',
    errorDescription = '서버 오류가 발생했습니다',
    validationErrorDescription = '입력 데이터 검증에 실패했습니다',
    ...apiResponseOptions
  } = options;

  const decorators = [];

  // 성공 응답 (200)
  if (successType) {
    decorators.push(
      ApiResponse({
        status: 200,
        description: successDescription,
        type: SuccessResponseDto<successType>,
        ...apiResponseOptions,
      }),
    );
  } else {
    decorators.push(
      ApiResponse({
        status: 200,
        description: successDescription,
        type: SuccessResponseDto,
        ...apiResponseOptions,
      }),
    );
  }

  // 검증 에러 응답 (400)
  decorators.push(
    ApiResponse({
      status: 400,
      description: validationErrorDescription,
      type: ValidationErrorResponseDto,
    }),
  );

  // 인증 에러 응답 (401)
  decorators.push(
    ApiResponse({
      status: 401,
      description: '인증이 필요합니다',
      type: ErrorResponseDto,
    }),
  );

  // 권한 에러 응답 (403)
  decorators.push(
    ApiResponse({
      status: 403,
      description: '접근 권한이 없습니다',
      type: ErrorResponseDto,
    }),
  );

  // 리소스 없음 에러 응답 (404)
  decorators.push(
    ApiResponse({
      status: 404,
      description: '요청한 리소스를 찾을 수 없습니다',
      type: ErrorResponseDto,
    }),
  );

  // 서버 에러 응답 (500)
  decorators.push(
    ApiResponse({
      status: 500,
      description: errorDescription,
      type: ErrorResponseDto,
    }),
  );

  return applyDecorators(...decorators);
}

/**
 * 목록 응답 데코레이터
 * 페이지네이션 정보가 포함된 목록 응답을 생성합니다.
 */
export function ApiListResponse<T>(itemType: Type<T>, description?: string) {
  return applyDecorators(
    ApiResponse({
      status: 200,
      description: description || '목록을 성공적으로 조회했습니다',
      type: SuccessResponseDto<[T]>,
    }),
    ApiResponse({
      status: 400,
      description: '입력 데이터 검증에 실패했습니다',
      type: ValidationErrorResponseDto,
    }),
    ApiResponse({
      status: 401,
      description: '인증이 필요합니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 500,
      description: '서버 오류가 발생했습니다',
      type: ErrorResponseDto,
    }),
  );
}

/**
 * 생성 응답 데코레이터
 * 리소스 생성 성공 응답을 생성합니다.
 */
export function ApiCreatedResponse<T>(itemType: Type<T>, description?: string) {
  return applyDecorators(
    ApiResponse({
      status: 201,
      description: description || '리소스가 성공적으로 생성되었습니다',
      type: SuccessResponseDto<T>,
    }),
    ApiResponse({
      status: 400,
      description: '입력 데이터 검증에 실패했습니다',
      type: ValidationErrorResponseDto,
    }),
    ApiResponse({
      status: 401,
      description: '인증이 필요합니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 409,
      description: '리소스가 이미 존재합니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 500,
      description: '서버 오류가 발생했습니다',
      type: ErrorResponseDto,
    }),
  );
}

/**
 * 수정 응답 데코레이터
 * 리소스 수정 성공 응답을 생성합니다.
 */
export function ApiUpdatedResponse<T>(itemType: Type<T>, description?: string) {
  return applyDecorators(
    ApiResponse({
      status: 200,
      description: description || '리소스가 성공적으로 수정되었습니다',
      type: SuccessResponseDto<T>,
    }),
    ApiResponse({
      status: 400,
      description: '입력 데이터 검증에 실패했습니다',
      type: ValidationErrorResponseDto,
    }),
    ApiResponse({
      status: 401,
      description: '인증이 필요합니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 404,
      description: '수정할 리소스를 찾을 수 없습니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 500,
      description: '서버 오류가 발생했습니다',
      type: ErrorResponseDto,
    }),
  );
}

/**
 * 삭제 응답 데코레이터
 * 리소스 삭제 성공 응답을 생성합니다.
 */
export function ApiDeletedResponse(description?: string) {
  return applyDecorators(
    ApiResponse({
      status: 200,
      description: description || '리소스가 성공적으로 삭제되었습니다',
      type: SuccessResponseDto<null>,
    }),
    ApiResponse({
      status: 401,
      description: '인증이 필요합니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 403,
      description: '삭제 권한이 없습니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 404,
      description: '삭제할 리소스를 찾을 수 없습니다',
      type: ErrorResponseDto,
    }),
    ApiResponse({
      status: 500,
      description: '서버 오류가 발생했습니다',
      type: ErrorResponseDto,
    }),
  );
}
