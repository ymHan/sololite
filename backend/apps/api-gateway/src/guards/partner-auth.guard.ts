import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ClientGrpc } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { GRPC_AUTH } from '@libs/grpc/tokens';
import { firstValueFrom } from 'rxjs';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

@Injectable()
export class PartnerAuthGuard implements CanActivate {
  private authService: any;

  constructor(
    private reflector: Reflector,
    @Inject(GRPC_AUTH) private readonly authClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.authService = this.authClient.getService<any>('AuthService');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    
    // JWT 토큰 우선 검증
    const jwtToken = this.extractJwtToken(request);
    if (jwtToken) {
      try {
        const result = await firstValueFrom(
          this.authService.verifyToken({ token: jwtToken })
        ) as any;
        
        if (result && result.isValid) {
          // 토큰 타입에 따라 파트너 또는 관리자 정보 설정
          if (result.payload && result.payload.type === 'partner') {
            const partner = await firstValueFrom(
              this.authService.validatePartnerToken({ token: jwtToken })
            );
            request['partner'] = partner;
          } else if (result.payload && result.payload.type === 'admin') {
            const admin = await firstValueFrom(
              this.authService.validateAdminToken({ token: jwtToken })
            );
            request['admin'] = admin;
          }
          return true;
        }
      } catch (error) {
        // JWT 검증 실패 시 인증코드로 폴백
      }
    }

    // 인증코드로 폴백
    const authCode = this.extractAuthCode(request);
    if (authCode) {
      try {
        const result = await firstValueFrom(
          this.authService.validatePartnerCode({ authCode })
        ) as any;
        
        if (result && result.isValid) {
          // 파트너 정보를 request에 설정
          const partner = await firstValueFrom(
            this.authService.getPartnerByAuthCode({ authCode })
          );
          request['partner'] = partner;
          
          // 인증코드 사용 기록
          await firstValueFrom(
            this.authService.recordAuthCodeUsage({ 
              authCode, 
              requestInfo: {
                ipAddress: request.ip || request.connection?.remoteAddress,
                userAgent: request.headers['user-agent'],
                timestamp: new Date().toISOString(),
              }
            })
          );
          
          return true;
        }
      } catch (error) {
        // 인증코드 검증 실패
      }
    }

    throw new UnauthorizedException('Authentication required');
  }

  private extractJwtToken(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return null;
  }

  private extractAuthCode(request: Request): string | null {
    // 헤더에서 인증코드 추출
    const headerAuthCode = request.headers['x-partner-auth-code'] as string;
    if (headerAuthCode) {
      return headerAuthCode;
    }

    // 쿼리 파라미터에서 인증코드 추출
    const queryAuthCode = request.query.authCode as string;
    if (queryAuthCode) {
      return queryAuthCode;
    }

    return null;
  }
}
