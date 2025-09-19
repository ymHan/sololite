import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class GrpcLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(GrpcLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const rpcContext = context.switchToRpc();
    const data = rpcContext.getData();
    const handler = context.getHandler();
    const className = context.getClass().name;
    const methodName = handler.name;

    this.logger.log(`gRPC Call: ${className}.${methodName}`);
    this.logger.debug(`Request data:`, data);

    const now = Date.now();
    return next.handle().pipe(
      tap((response) => {
        const responseTime = Date.now() - now;
        this.logger.log(`gRPC Response: ${className}.${methodName} - ${responseTime}ms`);
        this.logger.debug(`Response data:`, response);
      }),
    );
  }
}
