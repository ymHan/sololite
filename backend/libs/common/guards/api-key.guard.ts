import { Injectable, ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { REQUIRES_API_KEY_KEY } from '../decorators';
import { ApiKeyService } from '../auth';

@Injectable()
export class ApiKeyGuard {
  constructor(
    private reflector: Reflector,
    private apiKeyService: ApiKeyService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // @Public() 데코레이터가 있는 경우 인증을 건너뜀
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // @RequiresApiKey() 데코레이터가 있는 경우에만 API 키 검증
    const requiresApiKey = this.reflector.getAllAndOverride<boolean>(REQUIRES_API_KEY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiresApiKey) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const apiKey = this.extractApiKey(request);

    if (!apiKey) {
      throw new UnauthorizedException('API 키가 필요합니다.');
    }

    try {
      const apiKeyInfo = await this.apiKeyService.validateApiKey(apiKey);
      
      if (!apiKeyInfo) {
        throw new UnauthorizedException('유효하지 않은 API 키입니다.');
      }

      if (apiKeyInfo.status !== 'active') {
        throw new ForbiddenException('비활성화된 API 키입니다.');
      }

      if (apiKeyInfo.expiredAt && new Date() > apiKeyInfo.expiredAt) {
        throw new ForbiddenException('만료된 API 키입니다.');
      }

      // IP 주소 검증
      const clientIp = this.getClientIp(request);
      if (apiKeyInfo.allowedIps && apiKeyInfo.allowedIps.length > 0) {
        if (!apiKeyInfo.allowedIps.includes(clientIp)) {
          throw new ForbiddenException('허용되지 않은 IP 주소입니다.');
        }
      }

      // 요청 정보를 request에 저장
      request.apiKey = apiKeyInfo;
      request.partnerId = apiKeyInfo.partnerId;

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new UnauthorizedException('API 키 검증 중 오류가 발생했습니다.');
    }
  }

  private extractApiKey(request: any): string | null {
    // X-API-Key 헤더에서 추출
    const headerKey = request.headers['x-api-key'];
    if (headerKey) {
      return headerKey;
    }

    // Authorization 헤더에서 Bearer 토큰으로 추출
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // 쿼리 파라미터에서 추출
    const queryKey = request.query.api_key;
    if (queryKey) {
      return queryKey;
    }

    return null;
  }

  private getClientIp(request: any): string {
    return (
      request.headers['x-forwarded-for']?.split(',')[0] ||
      request.headers['x-real-ip'] ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      request.ip ||
      'unknown'
    );
  }
}
