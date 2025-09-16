import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Logger } from '@nestjs/common';

@Injectable()
export class PartnerAclGuard implements CanActivate {
  private readonly logger = new Logger(PartnerAclGuard.name);

  constructor(private _reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const request = context.switchToHttp().getRequest();

      // API 키 또는 JWT 토큰에서 파트너 ID 추출
      const partnerId = this.extractPartnerId(request);

      if (!partnerId) {
        this.logger.warn('No partner ID found in request');
        throw new UnauthorizedException('Partner ID is required');
      }

      // 파트너 권한 확인
      const hasPermission = await this.checkPartnerPermission(partnerId, request);

      if (!hasPermission) {
        this.logger.warn(`Partner ${partnerId} does not have permission for this action`);
        throw new ForbiddenException('Insufficient permissions');
      }

      // 요청에 파트너 ID 추가
      request.partnerId = partnerId;

      this.logger.debug(`Partner ${partnerId} authorized for request`);
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }

      this.logger.error('Error in PartnerAclGuard:', error);
      throw new ForbiddenException('Authorization failed');
    }
  }

  /**
   * 요청에서 파트너 ID 추출
   */
  private extractPartnerId(request: any): string | null {
    try {
      // 1. API Key 헤더에서 추출
      const apiKey = request.headers['x-api-key'];
      if (apiKey) {
        return this.parseApiKey(apiKey);
      }

      // 2. Authorization 헤더에서 JWT 토큰 추출
      const authHeader = request.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        return this.parseJwtToken(token);
      }

      // 3. 쿼리 파라미터에서 추출 (간편 API용)
      const partnerId = request.query?.partner_id || request.body?.partner_id;
      if (partnerId) {
        return partnerId;
      }

      return null;
    } catch (error) {
      this.logger.error('Failed to extract partner ID:', error);
      return null;
    }
  }

  /**
   * API 키에서 파트너 ID 파싱
   */
  private parseApiKey(apiKey: string): string | null {
    try {
      // API 키 형식: "partner_<partner_id>_<signature>"
      const parts = apiKey.split('_');
      if (parts.length >= 2 && parts[0] === 'partner') {
        return parts[1];
      }
      return null;
    } catch (error) {
      this.logger.error('Failed to parse API key:', error);
      return null;
    }
  }

  /**
   * JWT 토큰에서 파트너 ID 추출
   */
  private parseJwtToken(token: string): string | null {
    try {
      // JWT 토큰 디코딩 (실제 구현에서는 JWT 서비스 사용)
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      return payload.partner_id || payload.sub;
    } catch (error) {
      this.logger.error('Failed to parse JWT token:', error);
      return null;
    }
  }

  /**
   * 파트너 권한 확인
   */
  private async checkPartnerPermission(partnerId: string, request: any): Promise<boolean> {
    try {
      // 1. 파트너 활성 상태 확인
      const isActive = await this.checkPartnerActive(partnerId);
      if (!isActive) {
        this.logger.warn(`Partner ${partnerId} is not active`);
        return false;
      }

      // 2. 파트너별 ACL 확인
      const hasAclPermission = await this.checkPartnerAcl(partnerId, request);
      if (!hasAclPermission) {
        this.logger.warn(`Partner ${partnerId} does not have ACL permission`);
        return false;
      }

      // 3. 요청 제한 확인
      const withinLimits = await this.checkRequestLimits(partnerId, request);
      if (!withinLimits) {
        this.logger.warn(`Partner ${partnerId} exceeded request limits`);
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error(`Failed to check partner permission for ${partnerId}:`, error);
      return false;
    }
  }

  /**
   * 파트너 활성 상태 확인
   */
  private async checkPartnerActive(partnerId: string): Promise<boolean> {
    try {
      // 실제 구현에서는 데이터베이스에서 파트너 상태 확인
      // 임시로 항상 true 반환
      return true;
    } catch (error) {
      this.logger.error(`Failed to check partner active status for ${partnerId}:`, error);
      return false;
    }
  }

  /**
   * 파트너별 ACL 확인
   */
  private async checkPartnerAcl(partnerId: string, request: any): Promise<boolean> {
    try {
      // 실제 구현에서는 파트너별 접근 제어 목록 확인
      // 예: 특정 앱, 프로토콜, 노드에 대한 접근 권한
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { app, protocol, stream_type } = request.body || request.query;

      // 기본적으로 모든 파트너가 모든 기능에 접근 가능
      // 필요시 파트너별 세부 권한 설정
      return true;
    } catch (error) {
      this.logger.error(`Failed to check partner ACL for ${partnerId}:`, error);
      return false;
    }
  }

  /**
   * 요청 제한 확인
   */
  private async checkRequestLimits(partnerId: string, _request: any): Promise<boolean> {
    try {
      // 실제 구현에서는 파트너별 요청 제한 확인
      // 예: 일일 요청 수, 동시 연결 수 등
      return true;
    } catch (error) {
      this.logger.error(`Failed to check request limits for ${partnerId}:`, error);
      return false;
    }
  }
}
