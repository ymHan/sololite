import bcrypt from 'bcrypt';
import crypto from 'crypto';

/**
 * API 키 보안 유틸리티
 * 
 * API 키의 생성, 해시화, 검증을 위한 보안 유틸리티입니다.
 * bcrypt 알고리즘을 사용하여 레인보우 테이블 공격과
 * 타이밍 공격을 방지합니다.
 */
export class ApiKeyUtils {
  /**
   * bcrypt salt rounds 설정
   * API 키는 비밀번호보다 덜 자주 검증되므로 더 높은 보안 수준 적용
   */
  private static readonly SALT_ROUNDS = 14;

  /**
   * API 키 시크릿 생성
   * 
   * 충분한 엔트로피를 가진 안전한 API 키 시크릿을 생성합니다.
   * base64url 인코딩을 사용하여 URL 안전성을 보장합니다.
   * 
   * @returns {string} 생성된 API 키 시크릿
   * 
   * @example
   * ```typescript
   * const secret = ApiKeyUtils.generateKeySecret();
   * // 결과: 'abc123def456...' 형태의 48자리 문자열
   * ```
   * 
   * @security
   * - crypto.randomBytes(36): 288비트 엔트로피 (매우 안전)
   * - base64url 인코딩: URL 안전, 특수문자 없음
   * - 예측 불가능한 랜덤 값 생성
   */
  static generateKeySecret(): string {
    return crypto.randomBytes(36).toString('base64url');
  }

  /**
   * API 키 ID 생성
   * 
   * API 키의 공개 식별자를 생성합니다.
   * 프리픽스와 랜덤 문자열을 조합하여 고유성을 보장합니다.
   * 
   * @param prefix - API 키 프리픽스 (예: 'sk', 'pk')
   * @returns {string} 생성된 API 키 ID
   * 
   * @example
   * ```typescript
   * const keyId = ApiKeyUtils.generateKeyId('sk');
   * // 결과: 'sk_abc123def456...'
   * ```
   */
  static generateKeyId(prefix: string = 'sk'): string {
    const randomPart = crypto.randomBytes(16).toString('base64url');
    return `${prefix}_${randomPart}`;
  }

  /**
   * API 키 시크릿 해시화
   * 
   * API 키 시크릿을 bcrypt로 해시화하여 저장합니다.
   * 비밀번호 해시보다 높은 salt rounds를 사용하여
   * 추가적인 보안을 제공합니다.
   * 
   * @param keySecret - 원본 API 키 시크릿
   * @returns {Promise<string>} 해시화된 API 키 시크릿
   * 
   * @example
   * ```typescript
   * const hashedSecret = await ApiKeyUtils.hashKeySecret('abc123...');
   * // 결과: '$2b$14$...' 형태의 bcrypt 해시
   * ```
   * 
   * @security
   * - bcrypt 알고리즘: 레인보우 테이블 공격 방지
   * - Salt rounds 14: 브루트 포스 공격 방지
   * - 각 해시마다 다른 salt 사용
   * - 타이밍 공격 방지
   */
  static async hashKeySecret(keySecret: string): Promise<string> {
    return bcrypt.hash(keySecret, this.SALT_ROUNDS);
  }

  /**
   * API 키 시크릿 검증
   * 
   * 입력된 API 키 시크릿과 저장된 해시를 비교하여
   * 인증을 수행합니다. bcrypt의 내장 비교 함수를 사용하여
   * 타이밍 공격을 방지합니다.
   * 
   * @param keySecret - 검증할 API 키 시크릿
   * @param hashedSecret - 저장된 해시화된 API 키 시크릿
   * @returns {Promise<boolean>} API 키 시크릿 일치 여부
   * 
   * @example
   * ```typescript
   * const isValid = await ApiKeyUtils.verifyKeySecret('abc123...', storedHash);
   * if (isValid) {
   *   // API 키 검증 성공
   * } else {
   *   // API 키 검증 실패
   * }
   * ```
   * 
   * @security
   * - bcrypt.compare(): 타이밍 공격에 안전한 비교
   * - 해시 길이와 내용에 관계없이 일정한 시간 소요
   * - 민감한 정보 로깅 금지
   */
  static async verifyKeySecret(keySecret: string, hashedSecret: string): Promise<boolean> {
    return bcrypt.compare(keySecret, hashedSecret);
  }

  /**
   * API 키 전체 생성
   * 
   * API 키 ID와 시크릿을 조합하여 완전한 API 키를 생성합니다.
   * 생성된 키는 즉시 해시화되어 반환됩니다.
   * 
   * @param prefix - API 키 프리픽스
   * @returns {Promise<{keyId: string, keySecret: string, keyValue: string, hashedSecret: string}>} 생성된 API 키 정보
   * 
   * @example
   * ```typescript
   * const apiKey = await ApiKeyUtils.generateApiKey('sk');
   * console.log(apiKey.keyValue); // 'sk_abc123.def456...'
   * // keySecret은 생성 직후 해시화되어 hashedSecret에 저장
   * ```
   */
  static async generateApiKey(prefix: string = 'sk'): Promise<{
    keyId: string;
    keySecret: string;
    keyValue: string;
    hashedSecret: string;
  }> {
    const keyId = this.generateKeyId(prefix);
    const keySecret = this.generateKeySecret();
    const hashedSecret = await this.hashKeySecret(keySecret);
    const keyValue = `${keyId}.${keySecret}`;

    return {
      keyId,
      keySecret,
      keyValue,
      hashedSecret,
    };
  }

  /**
   * API 키 검증 (전체 키)
   * 
   * API 키 문자열에서 ID와 시크릿을 분리하여 검증합니다.
   * 
   * @param apiKey - 검증할 API 키 (keyId.keySecret 형태)
   * @param storedKeyId - 저장된 키 ID
   * @param storedHashedSecret - 저장된 해시화된 시크릿
   * @returns {Promise<boolean>} API 키 검증 결과
   * 
   * @example
   * ```typescript
   * const isValid = await ApiKeyUtils.verifyApiKey(
   *   'sk_abc123.def456...',
   *   'sk_abc123',
   *   '$2b$14$...'
   * );
   * ```
   */
  static async verifyApiKey(
    apiKey: string,
    storedKeyId: string,
    storedHashedSecret: string
  ): Promise<boolean> {
    const parts = apiKey.split('.');
    if (parts.length !== 2) {
      return false;
    }

    const [keyId, keySecret] = parts;
    
    // 키 ID 검증
    if (keyId !== storedKeyId) {
      return false;
    }

    // 키 시크릿 검증
    return this.verifyKeySecret(keySecret, storedHashedSecret);
  }

  /**
   * API 키에서 키 ID 추출
   * 
   * @param apiKey - API 키 문자열
   * @returns {string | null} 추출된 키 ID 또는 null
   */
  static extractKeyId(apiKey: string): string | null {
    const parts = apiKey.split('.');
    return parts.length === 2 ? parts[0] ?? null : null;
  }

  /**
   * API 키에서 키 시크릿 추출
   * 
   * @param apiKey - API 키 문자열
   * @returns {string | null} 추출된 키 시크릿 또는 null
   */
  static extractKeySecret(apiKey: string): string | null {
    const parts = apiKey.split('.');
    return parts.length === 2 ? parts[1] ?? null : null;
  }

  /**
   * 해시 복잡도 검증
   * 
   * 저장된 해시가 bcrypt 해시인지 검증합니다.
   * 
   * @param hash - 검증할 해시 문자열
   * @returns {boolean} bcrypt 해시 여부
   */
  static isBcryptHash(hash: string): boolean {
    return hash.startsWith('$2b$') && hash.length === 60;
  }

  /**
   * 보안 수준 검증
   * 
   * 현재 설정된 salt rounds를 반환합니다.
   * 
   * @returns {number} 현재 salt rounds
   */
  static getSecurityLevel(): number {
    return this.SALT_ROUNDS;
  }
}
