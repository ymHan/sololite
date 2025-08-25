import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AuthService } from '../auth.service';

@Injectable()
export class PartnerAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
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
    
    // JWT 토큰으로 인증 시도
    const jwtToken = this.extractJwtToken(request);
    if (jwtToken) {
      try {
        const partner = await this.authService.validatePartnerToken(jwtToken);
        request['partner'] = partner;
        return true;
      } catch (error) {
        // JWT 토큰이 유효하지 않으면 인증코드로 시도
      }
    }

    // 인증코드로 인증 시도
    const authCode = this.extractAuthCode(request);
    if (authCode) {
      const validationResult = await this.authService.validateAuthCode(authCode);
      
      if (validationResult.isValid && validationResult.partner) {
        request['partner'] = validationResult.partner;
        
        // 인증코드 사용 기록
        await this.authService.recordAuthCodeUsage(authCode, {
          ip: request.ip,
          userAgent: request.headers['user-agent'],
          endpoint: request.url,
          method: request.method,
        });
        
        return true;
      }
    }

    throw new UnauthorizedException('Authentication required');
  }

  private extractJwtToken(request: Request): string | undefined {
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return undefined;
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

    return undefined;
  }
}
