import { UserRole } from './user.types';

export interface JwtPayload {
  sub: string; // 사용자 ID
  email: string;
  roles?: UserRole[];
  partnerId?: string;
  iat: number; // 발급 시간
  exp: number; // 만료 시간
  iss?: string; // 발급자
  aud?: string; // 대상
}

export interface JwtRefreshPayload extends JwtPayload {
  refreshTokenId: string; // 리프레시 토큰 ID
}
