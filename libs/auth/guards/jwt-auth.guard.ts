import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';

/**
 * JWT 인증 가드
 * 
 * JWT 토큰을 통한 사용자 인증을 처리하는 가드입니다.
 * Passport의 JWT 전략을 확장하여 공개 엔드포인트 처리를 지원합니다.
 * 
 * 주요 기능:
 * - JWT 토큰 검증
 * - 공개 엔드포인트 처리 (@Public 데코레이터 지원)
 * - 인증 실패 시 자동 예외 처리
 * 
 * @Injectable JwtAuthGuard
 * @extends AuthGuard
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  /**
   * 인증 활성화 여부를 결정합니다.
   * 
   * @param context 실행 컨텍스트 (요청 정보 포함)
   * @returns 인증 통과 여부
   * 
   * @description
   * 1. 핸들러나 클래스에 @Public 데코레이터가 있는지 확인
   * 2. 공개 엔드포인트인 경우 인증 없이 통과
   * 3. 그렇지 않은 경우 JWT 토큰 검증 수행
   */
  canActivate(context: ExecutionContext) {
    /** 메타데이터에서 공개 엔드포인트 여부 확인 */
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);

    /** 공개 엔드포인트인 경우 인증 없이 통과 */
    if (isPublic) {
      return true;
    }

    /** 일반적인 JWT 인증 프로세스 수행 */
    return super.canActivate(context);
  }
}