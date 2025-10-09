import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

/**
 * JWT 전략
 * 
 * Passport를 사용한 JWT 토큰 기반 인증 전략입니다.
 * HTTP 요청의 Authorization 헤더에서 Bearer 토큰을 추출하고 검증합니다.
 * 
 * 주요 기능:
 * - Bearer 토큰 자동 추출
 * - JWT 토큰 서명 검증
 * - 토큰 페이로드 검증 및 사용자 정보 반환
 * - 토큰 만료 시간 확인
 * 
 * @Injectable JwtStrategy
 * @extends PassportStrategy
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      /** Authorization 헤더에서 Bearer 토큰 추출 */
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      /** 만료된 토큰 무시 여부 (false: 만료된 토큰 거부) */
      ignoreExpiration: false,
      /** JWT 서명 검증에 사용할 비밀키 */
      secretOrKey: configService.get('jwt.secret') || ''
    });
  }

  /**
   * JWT 토큰 페이로드를 검증하고 사용자 정보를 반환합니다.
   * 
   * @param payload JWT 토큰에서 추출된 페이로드
   * @returns 인증된 사용자 정보
   * @throws UnauthorizedException 토큰 페이로드가 유효하지 않은 경우
   * 
   * @description
   * 1. 페이로드에서 사용자 ID(sub) 확인
   * 2. 사용자 이메일, 역할, 권한 정보 추출
   * 3. 인증된 사용자 객체 반환
   */
  async validate(payload: any) {
    /** 사용자 ID가 없는 경우 인증 실패 */
    if (!payload.sub) {
      throw new UnauthorizedException('Invalid token payload');
    }
    
    /** 인증된 사용자 정보 반환 */
    return {
      userId: payload.sub,
      email: payload.email,
      roles: payload.roles || [],
      permissions: payload.permissions || [],
    };
  }
}
