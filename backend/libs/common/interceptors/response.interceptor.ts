import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { getCorrelationId } from '../logger/request-context';
import { SuccessResponseDto } from '../dto/success-response.dto';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, SuccessResponseDto<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<SuccessResponseDto<T>> {
    const correlationId = getCorrelationId();
    const timestamp = new Date().toISOString();

    return next.handle().pipe(
      map((data) => {
        // 이미 표준화된 응답인 경우 그대로 반환
        if (this.isStandardizedResponse(data)) {
          return data;
        }

        // 기본 성공 응답으로 변환
        return {
          success: true,
          message: this.getDefaultMessage(context),
          data,
          correlationId,
          timestamp,
        };
      }),
    );
  }

  private isStandardizedResponse(data: any): boolean {
    return (
      data &&
      typeof data === 'object' &&
      'success' in data &&
      'message' in data &&
      'data' in data &&
      'correlationId' in data &&
      'timestamp' in data
    );
  }

  private getDefaultMessage(context: ExecutionContext): string {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    switch (method) {
      case 'GET':
        return '데이터를 성공적으로 조회했습니다';
      case 'POST':
        return '데이터를 성공적으로 생성했습니다';
      case 'PUT':
      case 'PATCH':
        return '데이터를 성공적으로 수정했습니다';
      case 'DELETE':
        return '데이터를 성공적으로 삭제했습니다';
      default:
        return '요청이 성공적으로 처리되었습니다';
    }
  }
}
