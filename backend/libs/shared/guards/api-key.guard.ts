import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiKeyService } from '../services/api-key.service';
import { OwnerType } from '../../entities/auth-service/api-key.entity';

export interface ApiKeyMetadata {
  scopes?: string[];
  ownerTypes?: OwnerType[];
  required?: boolean;
}

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeyService: ApiKeyService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'] || request.headers['authorization']?.replace('Bearer ', '');

    // 메타데이터에서 API 키 요구사항 확인
    const apiKeyMetadata = this.reflector.get<ApiKeyMetadata>('apiKey', context.getHandler()) ||
                           this.reflector.get<ApiKeyMetadata>('apiKey', context.getClass());

    // API 키가 필수가 아닌 경우 (선택적 인증)
    if (!apiKeyMetadata?.required && !apiKey) {
      return true;
    }

    // API 키가 필요한데 제공되지 않은 경우
    if (!apiKey) {
      throw new UnauthorizedException('API key is required');
    }

    try {
      // 클라이언트 IP 추출
      const clientIp = this.getClientIp(request);

      // API 키 검증
      const validationResult = await this.apiKeyService.validateApiKey(
        apiKey,
        apiKeyMetadata?.scopes || [],
        clientIp,
      );

      if (!validationResult.isValid) {
        throw new UnauthorizedException(validationResult.error || 'Invalid API key');
      }

      // 소유자 타입 검증 (필요한 경우)
      if (apiKeyMetadata?.ownerTypes && 
          !apiKeyMetadata.ownerTypes.includes(validationResult.ownerType)) {
        throw new ForbiddenException('API key owner type not allowed for this endpoint');
      }

      // 요청 객체에 검증된 정보 추가
      request.apiKey = validationResult.apiKey;
      request.partner = validationResult.partner;
      request.ownerType = validationResult.ownerType;
      request.ownerId = validationResult.ownerId;
      request.scopes = validationResult.scopes;

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }
      
      console.error('API key validation error:', error);
      throw new UnauthorizedException('API key validation failed');
    }
  }

  /**
   * 클라이언트 IP 주소 추출
   * @param request - HTTP 요청 객체
   * @returns 클라이언트 IP 주소
   */
  private getClientIp(request: any): string {
    return (
      request.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      request.headers['x-real-ip'] ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      request.ip ||
      'unknown'
    );
  }
}
