import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';

/**
 * JWT 리프레시 전략
 * 
 * 리프레시 토큰을 통한 새로운 액세스 토큰 발급을 위한 전략입니다.
 * 요청 본문에서 리프레시 토큰을 추출하고 검증합니다.
 * 
 * 주요 기능:
 * - 요청 본문에서 리프레시 토큰 추출
 * - 리프레시 토큰 서명 검증
 * - 토큰 페이로드 검증 및 사용자 정보 반환
 * - 새로운 액세스 토큰 발급을 위한 사용자 식별
 * 
 * @Injectable JwtRefreshStrategy
 * @extends PassportStrategy
 */
@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor() {
    super({
      /** 요청 본문에서 리프레시 토큰 추출 */
      jwtFromRequest: (req) => req.body.refreshToken,
      /** 만료된 토큰 무시 여부 (false: 만료된 토큰 거부) */
      ignoreExpiration: false,
      /** 리프레시 토큰 서명 검증에 사용할 비밀키 */
      secretOrKey: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
    });
  }

  /**
   * 리프레시 토큰 페이로드를 검증하고 사용자 정보를 반환합니다.
   * 
   * @param payload 리프레시 토큰에서 추출된 페이로드
   * @returns 인증된 사용자 정보 (새로운 액세스 토큰 발급용)
   * 
   * @description
   * 1. 페이로드에서 사용자 ID와 이메일 추출
   * 2. 새로운 액세스 토큰 발급을 위한 최소한의 사용자 정보 반환
   * 3. 리프레시 토큰의 유효성 확인
   */
  async validate(payload: any) {
    /** 새로운 액세스 토큰 발급을 위한 사용자 정보 반환 */
    return { 
      userId: payload.sub, 
      email: payload.email 
    };
  }
}
