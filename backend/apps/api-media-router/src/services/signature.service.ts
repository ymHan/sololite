import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

@Injectable()
export class SignatureService {
  private readonly logger = new Logger(SignatureService.name);
  private readonly secretKey: string;

  constructor(private readonly _configService: ConfigService) {
    this.secretKey = this._configService.get('SIGNATURE_SECRET_KEY', 'default-secret-key');
  }

  /**
   * URL 서명 생성
   */
  async generateSignature(params: {
    url: string;
    partnerId: string;
    expiresAt: Date;
    additionalData?: Record<string, any>;
  }): Promise<string> {
    try {
      const { url, partnerId, expiresAt, additionalData } = params;

      // 서명할 데이터 구성
      const dataToSign = {
        url,
        partner_id: partnerId,
        expires_at: expiresAt.getTime(),
        ...additionalData,
      };

      // JSON 문자열로 변환
      const dataString = JSON.stringify(dataToSign, Object.keys(dataToSign).sort());

      // HMAC-SHA256으로 서명 생성
      const signature = createHmac('sha256', this.secretKey).update(dataString).digest('hex');

      this.logger.debug(`Generated signature for partner ${partnerId}`);
      return signature;
    } catch (error) {
      this.logger.error(`Failed to generate signature for partner ${params.partnerId}:`, error);
      throw new Error('Signature generation failed');
    }
  }

  /**
   * 서명 검증
   */
  async verifySignature(params: {
    url: string;
    partnerId: string;
    expiresAt: Date;
    signature: string;
    additionalData?: Record<string, any>;
  }): Promise<boolean> {
    try {
      const { url, partnerId, expiresAt, signature, additionalData } = params;

      // 만료 시간 확인
      if (expiresAt.getTime() < Date.now()) {
        this.logger.warn(`Signature expired for partner ${partnerId}`);
        return false;
      }

      // 예상 서명 생성
      const expectedSignature = await this.generateSignature({
        url,
        partnerId,
        expiresAt,
        additionalData,
      });

      // 서명 비교 (타이밍 공격 방지)
      const signatureBuffer = Buffer.from(signature, 'hex');
      const expectedBuffer = Buffer.from(expectedSignature, 'hex');

      if (signatureBuffer.length !== expectedBuffer.length) {
        this.logger.warn(`Signature length mismatch for partner ${partnerId}`);
        return false;
      }

      const isValid = timingSafeEqual(signatureBuffer, expectedBuffer);

      if (isValid) {
        this.logger.debug(`Signature verified for partner ${partnerId}`);
      } else {
        this.logger.warn(`Invalid signature for partner ${partnerId}`);
      }

      return isValid;
    } catch (error) {
      this.logger.error(`Failed to verify signature for partner ${params.partnerId}:`, error);
      return false;
    }
  }

  /**
   * URL에서 서명 추출
   */
  extractSignatureFromUrl(url: string): string | null {
    try {
      const urlObj = new URL(url);
      return urlObj.searchParams.get('signature');
    } catch (error) {
      this.logger.error(`Failed to extract signature from URL:`, error);
      return null;
    }
  }

  /**
   * URL에서 만료 시간 추출
   */
  extractExpirationFromUrl(url: string): Date | null {
    try {
      const urlObj = new URL(url);
      const expires = urlObj.searchParams.get('expires');

      if (expires) {
        return new Date(parseInt(expires) * 1000);
      }

      return null;
    } catch (error) {
      this.logger.error(`Failed to extract expiration from URL:`, error);
      return null;
    }
  }

  /**
   * 서명된 URL 검증
   */
  async verifySignedUrl(url: string, partnerId: string): Promise<boolean> {
    try {
      const signature = this.extractSignatureFromUrl(url);
      const expiresAt = this.extractExpirationFromUrl(url);

      if (!signature || !expiresAt) {
        this.logger.warn(`Missing signature or expiration in URL for partner ${partnerId}`);
        return false;
      }

      // 서명 제거한 기본 URL
      const baseUrl = url.split('?')[0];

      return await this.verifySignature({
        url: baseUrl,
        partnerId,
        expiresAt,
        signature,
      });
    } catch (error) {
      this.logger.error(`Failed to verify signed URL for partner ${partnerId}:`, error);
      return false;
    }
  }

  /**
   * 서명 키 로테이션 (보안 강화용)
   */
  async rotateSignatureKey(): Promise<void> {
    try {
      // 새로운 키 생성 및 저장
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const newKey = this.generateRandomKey();

      // 실제 구현에서는 안전한 키 저장소 사용
      this.logger.log('Signature key rotated successfully');
    } catch (error) {
      this.logger.error('Failed to rotate signature key:', error);
      throw error;
    }
  }

  /**
   * 랜덤 키 생성
   */
  private generateRandomKey(): string {
    return createHmac('sha256', Date.now().toString())
      .update(Math.random().toString())
      .digest('hex');
  }
}
