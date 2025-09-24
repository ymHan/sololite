import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiKeyService } from '../services/api-key.service';
import { OwnerType } from '@libs/entities/auth-service/api-key.entity';

/**
 * API 키 메타데이터 인터페이스
 * 
 * @interface ApiKeyMetadata
 */
export interface ApiKeyMetadata {
  /** 필요한 스코프 목록 */
  scopes?: string[];
  /** 허용된 소유자 타입 목록 */
  ownerTypes?: OwnerType[];
  /** API 키 필수 여부 */
  required?: boolean;
  /** 소유자 타입 */
  ownerType?: OwnerType;
  /** 소유자 ID */
  ownerId?: string;
  /** 필요한 상태 */
  requiredStatus?: string;
}

/**
 * API 키 인증 가드
 * 
 * HTTP 요청에서 API 키를 검증하는 NestJS 가드입니다.
 * 요청 헤더에서 API 키를 추출하고, 메타데이터에 따라
 * 선택적 또는 필수 인증을 수행합니다.
 * 
 * @Injectable
 * @implements CanActivate
 * 
 * @example
 * ```typescript
 * @Controller('api')
 * @UseGuards(ApiKeyGuard)
 * export class ApiController {
 *   @Get('public')
 *   @OptionalApiKey(['read'])
 *   getPublicData() { ... }
 * 
 *   @Post('private')
 *   @RequireApiKey(['write'], [OwnerType.PARTNER])
 *   createData() { ... }
 * }
 * ```
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  /**
   * 생성자
   * 
   * @param apiKeyService API 키 검증 서비스
   * @param reflector 메타데이터 리플렉터
   */
  constructor(
    private readonly apiKeyService: ApiKeyService,
    private readonly reflector: Reflector,
  ) {}

  /**
   * 가드 실행 메서드
   * 
   * 요청의 API 키를 검증하고 인증을 수행합니다.
   * 메타데이터에 따라 선택적 또는 필수 인증을 결정합니다.
   * 
   * @param context 실행 컨텍스트
   * @returns {Promise<boolean>} 인증 성공 여부
   * @throws {UnauthorizedException} API 키가 없거나 유효하지 않은 경우
   * @throws {ForbiddenException} 권한이 부족한 경우
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'] || request.headers['authorization']?.replace('Bearer ', '');

    // 메타데이터에서 API 키 요구사항 확인
    const apiKeyMetadata = this.reflector.get<ApiKeyMetadata>('apiKey', context.getHandler()) ||
                           this.reflector.get<ApiKeyMetadata>('apiKey', context.getClass());

    // API 키가 필수가 아닌 경우 (선택적 인증)
    if (!apiKeyMetadata?.required && !apiKey) {
      return true;
    }

    // API 키가 필요한데 제공되지 않은 경우
    if (!apiKey) {
      throw new UnauthorizedException('API key is required');
    }

    try {
      // 클라이언트 IP 추출
      const clientIp = this.getClientIp(request);

      // API 키 검증
      const validationResult = await this.apiKeyService.validateApiKey(
        apiKey,
        apiKeyMetadata?.scopes || [],
        clientIp,
      );

      if (!validationResult.isValid) {
        throw new UnauthorizedException(validationResult.error || 'Invalid API key');
      }

      // 소유자 타입 검증 (필요한 경우)
      if (apiKeyMetadata?.ownerTypes && 
          !apiKeyMetadata.ownerTypes.includes(validationResult.ownerType)) {
        throw new ForbiddenException('API key owner type not allowed for this endpoint');
      }

      // 요청 객체에 검증된 정보 추가
      request.apiKey = validationResult.apiKey;
      request.partner = validationResult.partner;
      request.ownerType = validationResult.ownerType;
      request.ownerId = validationResult.ownerId;
      request.scopes = validationResult.scopes;

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }
      
      console.error('API key validation error:', error);
      throw new UnauthorizedException('API key validation failed');
    }
  }

  /**
   * 클라이언트 IP 주소 추출
   * 
   * 프록시나 로드 밸런서를 고려하여 실제 클라이언트 IP를 추출합니다.
   * 다양한 헤더를 순차적으로 확인하여 가장 신뢰할 수 있는 IP를 반환합니다.
   * 
   * @param request HTTP 요청 객체
   * @returns {string} 클라이언트 IP 주소
   * 
   * @security
   * - X-Forwarded-For 헤더는 첫 번째 IP만 사용 (프록시 체인 고려)
   * - X-Real-IP 헤더는 단일 프록시 환경에서 사용
   * - 연결 정보는 직접 연결 시 사용
   */
  private getClientIp(request: any): string {
    return (
      request.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      request.headers['x-real-ip'] ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      request.ip ||
      'unknown'
    );
  }
}
