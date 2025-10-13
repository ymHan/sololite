import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected override async handleRequest(requestProps: ThrottlerRequest): Promise<boolean> {
    try {
      const result = await super.handleRequest(requestProps);
      return result;
    } catch (error) {
      // Rate limit 초과 시 커스텀 응답
      const retryAfter = Math.ceil(requestProps.ttl / 1000);
      
      throw new HttpException(
        {
          error: 'Rate limit exceeded',
          message: `Too many requests. Please try again in ${retryAfter} seconds.`,
          retryAfter,
          limit: requestProps.limit,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
