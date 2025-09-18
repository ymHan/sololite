import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {
  override handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    // 에러가 있거나 사용자가 없으면 예외 발생
    if (err || !user) {
      throw err || new UnauthorizedException('리프레시 토큰이 필요합니다.');
    }

    // 리프레시 토큰이 만료된 경우
    if (info?.name === 'TokenExpiredError') {
      throw new UnauthorizedException('리프레시 토큰이 만료되었습니다.');
    }

    // 리프레시 토큰이 유효하지 않은 경우
    if (info?.name === 'JsonWebTokenError') {
      throw new UnauthorizedException('유효하지 않은 리프레시 토큰입니다.');
    }

    return user;
  }
}
