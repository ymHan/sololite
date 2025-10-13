import { Injectable, Inject } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '@libs/shared/services/redis.service';

/**
 * JWT 서비스
 * 
 * JSON Web Token의 생성, 검증, 디코딩을 담당하는 서비스입니다.
 * JWT 토큰의 생명주기 관리를 통해 안전한 인증 시스템을 제공합니다.
 * 
 * 주요 기능:
 * - JWT 토큰 생성 (access token, refresh token)
 * - 토큰 서명 및 검증
 * - 토큰 페이로드 디코딩
 * - 토큰 만료 시간 관리
 * - 토큰 블랙리스트 관리
 * 
 * @Injectable JwtService
 */
@Injectable()
export class JwtService {
  constructor(
    @Inject(NestJwtService) private readonly jwtService: NestJwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  /**
   * 액세스 토큰을 생성합니다.
   * 
   * @param payload 토큰에 포함할 페이로드 데이터
   * @param expiresIn 토큰 만료 시간 (기본값: 15분)
   * @returns 생성된 JWT 토큰
   */
  async generateAccessToken(payload: any, expiresIn: string = '15m'): Promise<string> {
    try {
      const token = await this.jwtService.signAsync(payload, {
        expiresIn,
        secret: this.configService.get('jwt.secret'),
      });
      return token;
    } catch (error) {
      throw new Error(`Failed to generate access token: ${error.message}`);
    }
  }

  /**
   * 리프레시 토큰을 생성합니다.
   * 
   * @param payload 토큰에 포함할 페이로드 데이터
   * @param expiresIn 토큰 만료 시간 (기본값: 7일)
   * @returns 생성된 리프레시 토큰
   */
  async generateRefreshToken(payload: any, expiresIn: string = '7d'): Promise<string> {
    try {
      const refreshSecret = this.configService.get('jwt.refreshSecret') || 
                          this.configService.get('jwt.secret');
      
      const token = await this.jwtService.signAsync(payload, {
        expiresIn,
        secret: refreshSecret,
      });
      return token;
    } catch (error) {
      throw new Error(`Failed to generate refresh token: ${error.message}`);
    }
  }

  /**
   * JWT 토큰을 검증합니다.
   * 
   * @param token 검증할 JWT 토큰
   * @returns 검증 결과 및 디코딩된 페이로드
   */
  async verifyToken(token: string): Promise<any> {
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('jwt.secret'),
      });
      return payload;
    } catch (error) {
      throw new Error(`Token verification failed: ${error.message}`);
    }
  }

  /**
   * 리프레시 토큰을 검증합니다.
   * 
   * @param token 검증할 리프레시 토큰
   * @returns 검증 결과 및 디코딩된 페이로드
   */
  async verifyRefreshToken(token: string): Promise<any> {
    try {
      const refreshSecret = this.configService.get('jwt.refreshSecret') || 
                          this.configService.get('jwt.secret');
      
      const payload = await this.jwtService.verifyAsync(token, {
        secret: refreshSecret,
      });
      return payload;
    } catch (error) {
      throw new Error(`Refresh token verification failed: ${error.message}`);
    }
  }

  /**
   * 토큰을 디코딩합니다 (검증 없이).
   * 
   * @param token 디코딩할 JWT 토큰
   * @returns 디코딩된 페이로드
   */
  async decodeToken(token: string): Promise<any> {
    try {
      const payload = this.jwtService.decode(token);
      return payload;
    } catch (error) {
      throw new Error(`Token decoding failed: ${error.message}`);
    }
  }

  /**
   * 토큰을 블랙리스트에 추가합니다.
   * 
   * @param token 블랙리스트에 추가할 토큰
   * @param expiresAt 토큰 만료 시간
   * @returns 블랙리스트 추가 결과
   * 
   * @note Redis를 사용한 실제 블랙리스트 구현
   */
  async blacklistToken(token: string, expiresAt: Date): Promise<void> {
    try {
      await this.redisService.addToBlacklist(token, expiresAt);
    } catch (error) {
      throw new Error(`Failed to blacklist token: ${error.message}`);
    }
  }

  /**
   * 토큰이 블랙리스트에 있는지 확인합니다.
   * 
   * @param token 확인할 토큰
   * @returns 블랙리스트 여부
   * 
   * @note Redis를 사용한 실제 블랙리스트 확인 구현
   */
  async isTokenBlacklisted(token: string): Promise<boolean> {
    try {
      return await this.redisService.isTokenBlacklisted(token);
    } catch (error) {
      throw new Error(`Failed to check token blacklist: ${error.message}`);
    }
  }

  /**
   * 토큰을 해시합니다.
   * 
   * @param token 해시할 토큰
   * @returns 해시된 토큰
   */
  async hashToken(token: string): Promise<string> {
    try {
      const crypto = await import('crypto');
      return crypto.createHash('sha256').update(token).digest('hex');
    } catch (error) {
      throw new Error(`Token hashing failed: ${error.message}`);
    }
  }
}
