// libs/common/logger/all-exceptions.filter.ts
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
  LoggerService,
} from '@nestjs/common';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import type { Request, Response } from 'express';
import { getCorrelationId } from './request-context';

function getErrorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'string') return e;
  try {
    return JSON.stringify(e);
  } catch {
    return 'Unknown error';
  }
}

function getErrorName(e: unknown): string {
  if (e instanceof Error && e.name) return e.name;
  return 'Error';
}

function getStack(e: unknown): string | undefined {
  return e instanceof Error ? e.stack : undefined;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly logger: LoggerService, // ✅ any → LoggerService
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const responsePayload: unknown =
      exception instanceof HttpException ? exception.getResponse() : undefined;

    const corr = getCorrelationId();

    // 구조화 로그
    this.logger.error({
      message: 'unhandled_exception',
      correlationId: corr,
      method: req?.method,
      path: req?.originalUrl ?? req?.url,
      status,
      error: getErrorMessage(exception),
      name: getErrorName(exception),
      stack: getStack(exception),
      response: responsePayload,
    });

    // 안전한 에러 응답
    res.status(status).json({
      correlationId: corr,
      statusCode: status,
      error: getErrorName(exception),
      message: getErrorMessage(exception),
    });
  }
}
