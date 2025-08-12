import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  RequestTimeoutException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable, throwError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  constructor(private readonly configService: ConfigService) {}
  intercept(_ctx: ExecutionContext, next: CallHandler): Observable<any> {
    const ms = this.configService.get<number>('timeoutMs') ?? 8000;
    return next.handle().pipe(
      timeout(ms),
      catchError((err) =>
        throwError(() => (err?.name === 'TimeoutError' ? new RequestTimeoutException() : err)),
      ),
    );
  }
}
