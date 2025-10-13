import { Request } from 'express';

/**
 * 요청 정보 추출 유틸리티
 * 
 * HTTP 요청에서 필요한 정보를 안전하게 추출하는 유틸리티 함수들입니다.
 * 보안과 프라이버시를 고려하여 적절한 정보만 추출합니다.
 * 
 * @file request.utils.ts
 */

/**
 * 요청에서 사용자 에이전트를 추출합니다.
 * 
 * @param req Express 요청 객체
 * @returns 사용자 에이전트 문자열 또는 빈 문자열
 * 
 * @example
 * ```typescript
 * const userAgent = extractUserAgent(req);
 * // "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
 * ```
 */
export function extractUserAgent(req: Request): string {
  try {
    return req.headers['user-agent'] || '';
  } catch (error) {
    console.warn('Failed to extract user agent:', error);
    return '';
  }
}

/**
 * 요청에서 IP 주소를 추출합니다.
 * 
 * @param req Express 요청 객체
 * @returns IP 주소 문자열 또는 빈 문자열
 * 
 * @description
 * 프록시나 로드 밸런서를 고려하여 다음 순서로 IP를 추출합니다:
 * 1. X-Forwarded-For 헤더 (첫 번째 IP)
 * 2. X-Real-IP 헤더
 * 3. req.connection.remoteAddress
 * 4. req.socket.remoteAddress
 * 5. req.ip
 * 
 * @example
 * ```typescript
 * const ipAddress = extractIpAddress(req);
 * // "192.168.1.100"
 * ```
 */
export function extractIpAddress(req: Request): string {
  try {
    // X-Forwarded-For 헤더에서 첫 번째 IP 추출
    const forwardedFor = req.headers['x-forwarded-for'];
    if (forwardedFor) {
      const ips = Array.isArray(forwardedFor) 
        ? forwardedFor[0] 
        : forwardedFor.split(',')[0].trim();
      if (ips && ips !== 'unknown') {
        return ips;
      }
    }

    // X-Real-IP 헤더 확인
    const realIp = req.headers['x-real-ip'];
    if (realIp && realIp !== 'unknown') {
      return Array.isArray(realIp) ? realIp[0] : realIp;
    }

    // 연결 정보에서 IP 추출
    const connectionIp = req.connection?.remoteAddress || 
                        req.socket?.remoteAddress || 
                        req.ip;

    if (connectionIp) {
      // IPv6 링크 로컬 주소를 IPv4로 변환
      if (connectionIp === '::1' || connectionIp === '::ffff:127.0.0.1') {
        return '127.0.0.1';
      }
      if (connectionIp.startsWith('::ffff:')) {
        return connectionIp.substring(7);
      }
      return connectionIp;
    }

    return '';
  } catch (error) {
    console.warn('Failed to extract IP address:', error);
    return '';
  }
}

/**
 * 요청에서 국가 코드를 추출합니다.
 * 
 * @param req Express 요청 객체
 * @returns 국가 코드 문자열 또는 빈 문자열
 * 
 * @example
 * ```typescript
 * const countryCode = extractCountryCode(req);
 * // "KR"
 * ```
 */
export function extractCountryCode(req: Request): string {
  try {
    // CloudFlare의 CF-IPCountry 헤더
    const cfCountry = req.headers['cf-ipcountry'];
    if (cfCountry && cfCountry !== 'XX') {
      return Array.isArray(cfCountry) ? cfCountry[0] : cfCountry;
    }

    // 기타 지역 정보 헤더들
    const geoCountry = req.headers['x-country-code'] || 
                      req.headers['x-geo-country'];
    
    if (geoCountry) {
      return Array.isArray(geoCountry) ? geoCountry[0] : geoCountry;
    }

    return '';
  } catch (error) {
    console.warn('Failed to extract country code:', error);
    return '';
  }
}

/**
 * 요청에서 도시 정보를 추출합니다.
 * 
 * @param req Express 요청 객체
 * @returns 도시명 문자열 또는 빈 문자열
 * 
 * @example
 * ```typescript
 * const city = extractCity(req);
 * // "Seoul"
 * ```
 */
export function extractCity(req: Request): string {
  try {
    const city = req.headers['x-city'] || 
                 req.headers['x-geo-city'] ||
                 req.headers['cf-city'];
    
    if (city) {
      return Array.isArray(city) ? city[0] : city;
    }

    return '';
  } catch (error) {
    console.warn('Failed to extract city:', error);
    return '';
  }
}

/**
 * 요청에서 디바이스 지문을 생성합니다.
 * 
 * @param req Express 요청 객체
 * @returns 디바이스 지문 문자열
 * 
 * @description
 * 사용자 에이전트, 언어 설정, 화면 해상도 등을 기반으로
 * 디바이스를 식별할 수 있는 지문을 생성합니다.
 * 
 * @example
 * ```typescript
 * const fingerprint = generateDeviceFingerprint(req);
 * // "a1b2c3d4e5f6..."
 * ```
 */
export function generateDeviceFingerprint(req: Request): string {
  try {
    const components = [
      req.headers['user-agent'] || '',
      req.headers['accept-language'] || '',
      req.headers['accept-encoding'] || '',
      req.headers['accept'] || '',
    ];

    const fingerprint = components.join('|');
    
    // 간단한 해시 생성 (실제 구현에서는 crypto 모듈 사용 권장)
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 32bit 정수로 변환
    }
    
    return Math.abs(hash).toString(16);
  } catch (error) {
    console.warn('Failed to generate device fingerprint:', error);
    return '';
  }
}

/**
 * 요청이 모바일 디바이스에서 온 것인지 확인합니다.
 * 
 * @param req Express 요청 객체
 * @returns 모바일 여부
 * 
 * @example
 * ```typescript
 * const isMobile = isMobileDevice(req);
 * // true
 * ```
 */
export function isMobileDevice(req: Request): boolean {
  try {
    const userAgent = extractUserAgent(req).toLowerCase();
    
    const mobileKeywords = [
      'mobile', 'android', 'iphone', 'ipad', 'ipod',
      'blackberry', 'windows phone', 'opera mini',
      'iemobile', 'mobile safari'
    ];
    
    return mobileKeywords.some(keyword => userAgent.includes(keyword));
  } catch (error) {
    console.warn('Failed to detect mobile device:', error);
    return false;
  }
}

/**
 * 요청 정보를 종합적으로 추출합니다.
 * 
 * @param req Express 요청 객체
 * @returns 요청 정보 객체
 * 
 * @example
 * ```typescript
 * const requestInfo = extractRequestInfo(req);
 * // {
 * //   userAgent: "Mozilla/5.0...",
 * //   ipAddress: "192.168.1.100",
 * //   countryCode: "KR",
 * //   city: "Seoul",
 * //   deviceFingerprint: "a1b2c3d4",
 * //   isMobile: false
 * // }
 * ```
 */
export function extractRequestInfo(req: Request) {
  return {
    userAgent: extractUserAgent(req),
    ipAddress: extractIpAddress(req),
    countryCode: extractCountryCode(req),
    city: extractCity(req),
    deviceFingerprint: generateDeviceFingerprint(req),
    isMobile: isMobileDevice(req),
  };
}
