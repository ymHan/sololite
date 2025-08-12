// libs/common/logger/request-id.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { withRequestContext } from './request-context';
import { randomUUID } from 'crypto';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const header = 'x-request-id';
    const incoming = (req.headers[header] as string) || '';
    const correlationId = incoming || randomUUID();
    res.setHeader(header, correlationId);
    withRequestContext(correlationId, next);
  }
}
