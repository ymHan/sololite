// apps/api-admin-service/src/interceptors/grpc-logging.interceptor.ts
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  LoggerService,
  NestInterceptor,
} from '@nestjs/common';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Inject } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { RpcException } from '@nestjs/microservices';
import { getCorrelationId } from '@logger/index';

@Injectable()
export class GrpcLoggingInterceptor implements NestInterceptor {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly logger: LoggerService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const rpcContext = context.switchToRpc();
    const data = rpcContext.getData();
    
    // gRPC 컨텍스트에서 패턴 정보 추출
    const pattern = this.extractPatternFromContext(context);
    const correlationId = getCorrelationId() || 'grpc-' + Date.now();
    const startTime = Date.now();

    // gRPC 요청 로깅
    this.logger.log({
      message: 'gRPC Request',
      pattern,
      correlationId,
      data: this.sanitizeData(data),
      service: 'admin-service',
    });

    return next.handle().pipe(
      tap({
        next: (result) => {
          const elapsed = Date.now() - startTime;
          // gRPC 응답 로깅
          this.logger.log({
            message: 'gRPC Response',
            pattern,
            correlationId,
            elapsed: `${elapsed}ms`,
            service: 'admin-service',
          });
        },
        error: (error) => {
          const elapsed = Date.now() - startTime;
          // gRPC 에러 로깅
          this.logger.error({
            message: 'gRPC Error',
            pattern,
            correlationId,
            elapsed: `${elapsed}ms`,
            error: error.message,
            stack: error.stack,
            service: 'admin-service',
          });
        },
      }),
    );
  }

  // ExecutionContext에서 gRPC 패턴 정보 추출
  private extractPatternFromContext(context: ExecutionContext): string {
    try {
      // gRPC 컨트롤러에서 메서드 정보 추출
      const handler = context.getHandler();
      const controller = context.getClass();
      
      if (handler && handler.name && controller && controller.name) {
        // AdminController -> AdminService로 변환하여 패턴 생성
        const serviceName = controller.name.replace('Controller', 'Service');
        return `${serviceName}.${handler.name}`;
      }
      
      // 핸들러 이름만 있는 경우
      if (handler && handler.name) {
        return handler.name;
      }
      
      // 기본값 반환
      return 'unknown-grpc-method';
    } catch (error) {
      return 'unknown-grpc-method';
    }
  }

  // 민감한 데이터 마스킹
  private sanitizeData(data: any): any {
    if (!data) return data;
    
    const sensitiveFields = ['password', 'token', 'secret', 'key'];
    const sanitized = { ...data };
    
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '***MASKED***';
      }
    });
    
    return sanitized;
  }
}
