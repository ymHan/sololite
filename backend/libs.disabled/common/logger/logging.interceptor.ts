// libs/common/logger/logging.interceptor.ts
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
import { Request } from 'express';
import { getCorrelationId } from './request-context';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly logger: LoggerService, // ✅ any → LoggerService
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // ✅ 반환 타입 명확화
    const req = context.switchToHttp().getRequest<Request>();
    const correlationId = getCorrelationId();
    const startTime = Date.now();

    this.logger.log(`[REQ] ${req.method} ${req.originalUrl} correlationId=${correlationId}`);

    return next.handle().pipe(
      tap(() => {
        const elapsed = Date.now() - startTime;
        this.logger.log(
          `[RES] ${req.method} ${req.originalUrl} ${elapsed}ms correlationId=${correlationId}`,
        );
      }),
    );
  }
}
