import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET', 'your-secret-key'),
    });
  }

  async validate(payload: any) {
    try {
      // 파트너 토큰인 경우 파트너 정보 검증
      if (payload.type === 'partner') {
        const partner = await this.authService.validatePartnerToken(
          ExtractJwt.fromAuthHeaderAsBearerToken()(this.context?.getRequest())
        );
        return { ...payload, partner };
      }

      // 일반 사용자 토큰인 경우 (향후 확장)
      return payload;
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
