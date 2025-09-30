/**
 * 유효성 검증 유틸리티 함수들
 * 
 * 데이터 유효성 검증, 형식 확인, 정규식 검증 등을 위한 공통 유틸리티 함수들을 제공합니다.
 * 
 * @file validation.utils.ts
 */

/**
 * 이메일 형식이 유효한지 확인합니다.
 * 
 * @param email 확인할 이메일
 * @returns 유효한 이메일인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidEmail('user@example.com');
 * // true
 * ```
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * URL 형식이 유효한지 확인합니다.
 * 
 * @param url 확인할 URL
 * @returns 유효한 URL인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidUrl('https://example.com');
 * // true
 * ```
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * 전화번호 형식이 유효한지 확인합니다.
 * 
 * @param phone 확인할 전화번호
 * @returns 유효한 전화번호인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidPhone('010-1234-5678');
 * // true
 * ```
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\d\-\+\(\)\s]+$/;
  return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
}

/**
 * 한국 전화번호 형식이 유효한지 확인합니다.
 * 
 * @param phone 확인할 전화번호
 * @returns 유효한 한국 전화번호인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidKoreanPhone('010-1234-5678');
 * // true
 * ```
 */
export function isValidKoreanPhone(phone: string): boolean {
  const koreanPhoneRegex = /^(010|011|016|017|018|019)-\d{3,4}-\d{4}$/;
  return koreanPhoneRegex.test(phone);
}

/**
 * 비밀번호 강도를 확인합니다.
 * 
 * @param password 확인할 비밀번호
 * @param minLength 최소 길이 (기본값: 8)
 * @returns 비밀번호 강도 정보
 * 
 * @example
 * ```typescript
 * const strength = checkPasswordStrength('MyPassword123!');
 * // { score: 4, feedback: ['길이 충족', '대문자 포함', '숫자 포함', '특수문자 포함'] }
 * ```
 */
export function checkPasswordStrength(password: string, minLength: number = 8): {
  score: number;
  feedback: string[];
  isValid: boolean;
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= minLength) {
    score++;
    feedback.push('길이 충족');
  } else {
    feedback.push(`최소 ${minLength}자 이상 필요`);
  }

  if (/[a-z]/.test(password)) {
    score++;
    feedback.push('소문자 포함');
  } else {
    feedback.push('소문자 필요');
  }

  if (/[A-Z]/.test(password)) {
    score++;
    feedback.push('대문자 포함');
  } else {
    feedback.push('대문자 필요');
  }

  if (/\d/.test(password)) {
    score++;
    feedback.push('숫자 포함');
  } else {
    feedback.push('숫자 필요');
  }

  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    score++;
    feedback.push('특수문자 포함');
  } else {
    feedback.push('특수문자 필요');
  }

  return {
    score,
    feedback,
    isValid: score >= 4
  };
}

/**
 * 한국 주민등록번호 형식이 유효한지 확인합니다.
 * 
 * @param ssn 확인할 주민등록번호
 * @returns 유효한 주민등록번호인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidKoreanSSN('123456-1234567');
 * // true
 * ```
 */
export function isValidKoreanSSN(ssn: string): boolean {
  const ssnRegex = /^\d{6}-\d{7}$/;
  if (!ssnRegex.test(ssn)) {
    return false;
  }

  const numbers = ssn.replace('-', '');
  const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
  let sum = 0;

  for (let i = 0; i < 12; i++) {
    sum += parseInt(numbers[i]) * weights[i];
  }

  const remainder = sum % 11;
  const checkDigit = remainder < 2 ? remainder : 11 - remainder;

  return checkDigit === parseInt(numbers[12]);
}

/**
 * 사업자등록번호 형식이 유효한지 확인합니다.
 * 
 * @param businessNumber 확인할 사업자등록번호
 * @returns 유효한 사업자등록번호인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidBusinessNumber('123-45-67890');
 * // true
 * ```
 */
export function isValidBusinessNumber(businessNumber: string): boolean {
  const businessRegex = /^\d{3}-\d{2}-\d{5}$/;
  if (!businessRegex.test(businessNumber)) {
    return false;
  }

  const numbers = businessNumber.replace(/-/g, '');
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;

  for (let i = 0; i < 9; i++) {
    sum += parseInt(numbers[i]) * weights[i];
  }

  sum += Math.floor(parseInt(numbers[8]) * 5 / 10);
  const remainder = sum % 10;
  const checkDigit = remainder === 0 ? 0 : 10 - remainder;

  return checkDigit === parseInt(numbers[9]);
}

/**
 * IP 주소 형식이 유효한지 확인합니다.
 * 
 * @param ip 확인할 IP 주소
 * @returns 유효한 IP 주소인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidIP('192.168.1.1');
 * // true
 * ```
 */
export function isValidIP(ip: string): boolean {
  const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return ipRegex.test(ip);
}

/**
 * IPv6 주소 형식이 유효한지 확인합니다.
 * 
 * @param ipv6 확인할 IPv6 주소
 * @returns 유효한 IPv6 주소인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidIPv6('2001:0db8:85a3:0000:0000:8a2e:0370:7334');
 * // true
 * ```
 */
export function isValidIPv6(ipv6: string): boolean {
  const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
  return ipv6Regex.test(ipv6);
}

/**
 * MAC 주소 형식이 유효한지 확인합니다.
 * 
 * @param mac 확인할 MAC 주소
 * @returns 유효한 MAC 주소인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidMAC('00:1B:44:11:3A:B7');
 * // true
 * ```
 */
export function isValidMAC(mac: string): boolean {
  const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
  return macRegex.test(mac);
}

/**
 * 신용카드 번호 형식이 유효한지 확인합니다.
 * 
 * @param cardNumber 확인할 카드 번호
 * @returns 유효한 카드 번호인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidCreditCard('4111-1111-1111-1111');
 * // true
 * ```
 */
export function isValidCreditCard(cardNumber: string): boolean {
  const cleanNumber = cardNumber.replace(/\D/g, '');
  
  if (cleanNumber.length < 13 || cleanNumber.length > 19) {
    return false;
  }

  // Luhn 알고리즘
  let sum = 0;
  let isEven = false;

  for (let i = cleanNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cleanNumber[i]);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

/**
 * 날짜 형식이 유효한지 확인합니다.
 * 
 * @param date 확인할 날짜
 * @param format 날짜 형식 (기본값: 'YYYY-MM-DD')
 * @returns 유효한 날짜인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidDate('2024-01-15');
 * // true
 * ```
 */
export function isValidDate(date: string, format: string = 'YYYY-MM-DD'): boolean {
  const dateObj = new Date(date);
  return !isNaN(dateObj.getTime());
}

/**
 * 시간 형식이 유효한지 확인합니다.
 * 
 * @param time 확인할 시간
 * @param format 시간 형식 (기본값: 'HH:mm:ss')
 * @returns 유효한 시간인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidTime('14:30:00');
 * // true
 * ```
 */
export function isValidTime(time: string, format: string = 'HH:mm:ss'): boolean {
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;
  return timeRegex.test(time);
}

/**
 * 파일 확장자가 허용된 형식인지 확인합니다.
 * 
 * @param filename 확인할 파일명
 * @param allowedExtensions 허용된 확장자 배열
 * @returns 허용된 형식인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidFileExtension('document.pdf', ['pdf', 'doc', 'docx']);
 * // true
 * ```
 */
export function isValidFileExtension(filename: string, allowedExtensions: string[]): boolean {
  const extension = filename.split('.').pop()?.toLowerCase();
  return extension ? allowedExtensions.includes(extension) : false;
}

/**
 * 파일 크기가 허용된 범위인지 확인합니다.
 * 
 * @param fileSize 파일 크기 (바이트)
 * @param maxSize 최대 크기 (바이트)
 * @returns 허용된 크기인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidFileSize(1024000, 5 * 1024 * 1024); // 1MB < 5MB
 * // true
 * ```
 */
export function isValidFileSize(fileSize: number, maxSize: number): boolean {
  return fileSize <= maxSize;
}

/**
 * JSON 형식이 유효한지 확인합니다.
 * 
 * @param json 확인할 JSON 문자열
 * @returns 유효한 JSON인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidJSON('{"name": "John", "age": 30}');
 * // true
 * ```
 */
export function isValidJSON(json: string): boolean {
  try {
    JSON.parse(json);
    return true;
  } catch {
    return false;
  }
}

/**
 * UUID 형식이 유효한지 확인합니다.
 * 
 * @param uuid 확인할 UUID
 * @returns 유효한 UUID인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidUUID('550e8400-e29b-41d4-a716-446655440000');
 * // true
 * ```
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * 정규식 패턴이 유효한지 확인합니다.
 * 
 * @param pattern 확인할 정규식 패턴
 * @returns 유효한 정규식인지 여부
 * 
 * @example
 * ```typescript
 * const isValid = isValidRegex('^[a-zA-Z0-9]+$');
 * // true
 * ```
 */
export function isValidRegex(pattern: string): boolean {
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}

/**
 * 값이 null 또는 undefined인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns null 또는 undefined인지 여부
 * 
 * @example
 * ```typescript
 * const isNull = isNullish(null);
 * // true
 * ```
 */
export function isNullish(value: any): boolean {
  return value === null || value === undefined;
}

/**
 * 값이 빈 값인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 빈 값인지 여부
 * 
 * @example
 * ```typescript
 * const isEmpty = isEmpty('');
 * // true
 * ```
 */
export function isEmpty(value: any): boolean {
  if (isNullish(value)) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

/**
 * 값이 배열인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 배열인지 여부
 * 
 * @example
 * ```typescript
 * const isArray = isArray([1, 2, 3]);
 * // true
 * ```
 */
export function isArray(value: any): boolean {
  return Array.isArray(value);
}

/**
 * 값이 객체인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 객체인지 여부
 * 
 * @example
 * ```typescript
 * const isObject = isObject({ name: 'John' });
 * // true
 * ```
 */
export function isObject(value: any): boolean {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * 값이 문자열인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 문자열인지 여부
 * 
 * @example
 * ```typescript
 * const isString = isString('hello');
 * // true
 * ```
 */
export function isString(value: any): boolean {
  return typeof value === 'string';
}

/**
 * 값이 숫자인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 숫자인지 여부
 * 
 * @example
 * ```typescript
 * const isNumber = isNumber(123);
 * // true
 * ```
 */
export function isNumber(value: any): boolean {
  return typeof value === 'number' && !isNaN(value);
}

/**
 * 값이 불린인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 불린인지 여부
 * 
 * @example
 * ```typescript
 * const isBoolean = isBoolean(true);
 * // true
 * ```
 */
export function isBoolean(value: any): boolean {
  return typeof value === 'boolean';
}

/**
 * 값이 함수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 함수인지 여부
 * 
 * @example
 * ```typescript
 * const isFunction = isFunction(() => {});
 * // true
 * ```
 */
export function isFunction(value: any): boolean {
  return typeof value === 'function';
}

/**
 * 값이 Promise인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns Promise인지 여부
 * 
 * @example
 * ```typescript
 * const isPromise = isPromise(Promise.resolve());
 * // true
 * ```
 */
export function isPromise(value: any): boolean {
  return value instanceof Promise;
}

/**
 * 값이 Date 객체인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns Date 객체인지 여부
 * 
 * @example
 * ```typescript
 * const isDate = isDate(new Date());
 * // true
 * ```
 */
export function isDate(value: any): boolean {
  return value instanceof Date && !isNaN(value.getTime());
}

/**
 * 값이 Error 객체인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns Error 객체인지 여부
 * 
 * @example
 * ```typescript
 * const isError = isError(new Error('test'));
 * // true
 * ```
 */
export function isError(value: any): boolean {
  return value instanceof Error;
}

/**
 * 값이 유한수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 유한수인지 여부
 * 
 * @example
 * ```typescript
 * const isFinite = isFinite(123);
 * // true
 * ```
 */
export function isFinite(value: any): boolean {
  return Number.isFinite(value);
}

/**
 * 값이 정수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 정수인지 여부
 * 
 * @example
 * ```typescript
 * const isInteger = isInteger(123);
 * // true
 * ```
 */
export function isInteger(value: any): boolean {
  return Number.isInteger(value);
}

/**
 * 값이 양수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 양수인지 여부
 * 
 * @example
 * ```typescript
 * const isPositive = isPositive(123);
 * // true
 * ```
 */
export function isPositive(value: any): boolean {
  return isNumber(value) && value > 0;
}

/**
 * 값이 음수인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 음수인지 여부
 * 
 * @example
 * ```typescript
 * const isNegative = isNegative(-123);
 * // true
 * ```
 */
export function isNegative(value: any): boolean {
  return isNumber(value) && value < 0;
}

/**
 * 값이 0인지 확인합니다.
 * 
 * @param value 확인할 값
 * @returns 0인지 여부
 * 
 * @example
 * ```typescript
 * const isZero = isZero(0);
 * // true
 * ```
 */
export function isZero(value: any): boolean {
  return isNumber(value) && value === 0;
}
