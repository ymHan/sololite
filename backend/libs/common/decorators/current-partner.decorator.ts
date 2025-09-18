import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ApiKeyInfo } from '../types/api-key.types';

export const CurrentPartner = createParamDecorator(
  (data: keyof ApiKeyInfo | undefined, ctx: ExecutionContext): ApiKeyInfo | any => {
    const request = ctx.switchToHttp().getRequest();
    const apiKeyInfo = request.apiKey;

    return data ? apiKeyInfo?.[data] : apiKeyInfo;
  },
);
