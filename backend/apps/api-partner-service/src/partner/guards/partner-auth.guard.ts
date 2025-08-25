import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { PartnerService } from '../partner.service';

@Injectable()
export class PartnerAuthGuard implements CanActivate {
  constructor(
    private readonly partnerService: PartnerService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // @Public() 데코레이터가 있으면 인증 생략
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);
    
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const authCode = this.extractAuthCode(request);

    if (!authCode) {
      throw new UnauthorizedException('Partner authentication code is required');
    }

    // 파트너 인증코드 검증
    const partner = await this.partnerService.validateAuthCode(authCode);
    
    if (!partner) {
      throw new UnauthorizedException('Invalid partner authentication code');
    }

    // 파트너 정보를 request에 추가
    request['partner'] = partner;
    
    return true;
  }

  private extractAuthCode(request: Request): string | undefined {
    // 헤더에서 인증코드 추출 (X-Partner-Auth-Code)
    const headerAuth = request.headers['x-partner-auth-code'] as string;
    if (headerAuth) {
      return headerAuth;
    }

    // 쿼리 파라미터에서 인증코드 추출 (?authCode=...)
    const queryAuth = request.query.authCode as string;
    if (queryAuth) {
      return queryAuth;
    }

    // Authorization 헤더에서 Bearer 토큰 형태로 추출
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    return undefined;
  }
}
