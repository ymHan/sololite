import bcrypt from 'bcrypt';

/**
 * 비밀번호 해시 생성
 * 
 * 사용자 비밀번호를 안전하게 해시화하여 저장합니다.
 * bcrypt 알고리즘을 사용하며, salt rounds는 12로 설정하여
 * 보안성과 성능의 균형을 맞춥니다.
 * 
 * @param password 원본 비밀번호
 * @returns {Promise<string>} 해시화된 비밀번호
 * 
 * @example
 * ```typescript
 * const hashedPassword = await hashPassword('user123');
 * // 결과: '$2b$12$...' 형태의 해시 문자열
 * ```
 * 
 * @security
 * - bcrypt 알고리즘 사용으로 레인보우 테이블 공격 방지
 * - Salt rounds 12로 설정하여 브루트 포스 공격 방지
 * - 비밀번호는 절대 평문으로 저장하지 않음
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

/**
 * 비밀번호 검증
 * 
 * 사용자가 입력한 비밀번호와 저장된 해시를 비교하여
 * 인증을 수행합니다. bcrypt의 내장 비교 함수를 사용하여
 * 타이밍 공격을 방지합니다.
 * 
 * @param password 사용자가 입력한 원본 비밀번호
 * @param hashedPassword 데이터베이스에 저장된 해시화된 비밀번호
 * @returns {Promise<boolean>} 비밀번호 일치 여부
 * 
 * @example
 * ```typescript
 * const isValid = await comparePassword('user123', storedHash);
 * if (isValid) {
 *   // 로그인 성공
 * } else {
 *   // 로그인 실패
 * }
 * ```
 * 
 * @security
 * - bcrypt.compare()는 타이밍 공격에 안전한 비교 수행
 * - 해시 길이와 내용에 관계없이 일정한 시간 소요
 * - 민감한 정보 로깅 금지
 */
export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}
