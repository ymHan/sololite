import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { UserStatus } from '@libs/entities/auth-service/user.entity';

/**
 * 로컬 인증 전략
 * 
 * 이메일과 비밀번호를 사용한 로컬 인증을 처리하는 전략입니다.
 * 사용자 자격 증명을 검증하고 인증된 사용자 정보를 반환합니다.
 * 
 * 주요 기능:
 * - 이메일/비밀번호 기반 인증
 * - 사용자 자격 증명 검증
 * - 인증된 사용자 정보 반환
 * - 인증 실패 시 예외 처리
 * 
 * @Injectable LocalStrategy
 * @extends PassportStrategy
 */
@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {
    super({
      /** 사용자명 필드를 이메일로 설정 */
      usernameField: 'email',
      /** 비밀번호 필드명 설정 */
      passwordField: 'password',
    });
  }

  /**
   * 사용자 자격 증명을 검증합니다.
   * 
   * @param email 사용자 이메일
   * @param password 사용자 비밀번호
   * @returns 인증된 사용자 정보
   * @throws UnauthorizedException 인증 실패 시
   * 
   * @description
   * 1. 이메일과 비밀번호로 사용자 검증
   * 2. 데이터베이스에서 사용자 정보 조회
   * 3. 비밀번호 해시 비교
   * 4. 인증된 사용자 객체 반환
   */
  async validate(email: string, password: string): Promise<any> {
    try {
      // 입력값 검증
      if (!email || !password) {
        throw new UnauthorizedException('Email and password are required');
      }

      // 실제 사용자 검증 로직 구현
      // 1. 이메일로 사용자 조회
      const user = await this.userService.findByEmail(email);
      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // 2. 비밀번호 해시 검증
      const isPasswordValid = await this.userService.validatePassword(password, user.passwordHash);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // 3. 사용자 상태 확인 (활성화, 잠금 등)
      if (user.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException('Account is not active');
      }

      // 잠금 상태 확인
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        throw new UnauthorizedException('Account is locked');
      }

      // 4. 인증된 사용자 정보 반환
      return {
        userId: user.id,
        email: user.email,
        status: user.status,
        roles: user.roles?.map(role => role.code) || [],
        permissions: user.roles?.flatMap(role => 
          role.permissions?.map(permission => permission.code) || []
        ) || [],
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Authentication failed');
    }
  }
}
