import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rateLimit';

// Rate Limiting 옵션 타입 정의
export interface RateLimitOptions {
  ttl: number;
  limit: number;
  keyGenerator?: (request: any) => string;
}

export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);

// 미리 정의된 Rate Limiting 옵션들
export const RateLimitOptions = {
  // 기본 제한: 1분에 100회
  DEFAULT: {
    ttl: 60,
    limit: 100,
  },
  
  // 엄격한 제한: 1분에 10회
  STRICT: {
    ttl: 60,
    limit: 10,
  },
  
  // 느슨한 제한: 1분에 1000회
  LOOSE: {
    ttl: 60,
    limit: 1000,
  },
  
  // API 키별 제한: 1분에 500회
  API_KEY: {
    ttl: 60,
    limit: 500,
    keyGenerator: (request: any) => {
      const apiKey = request.headers['x-api-key'] || request.headers['authorization'] || '';
      return `api_key:${apiKey}`;
    },
  },
  
  // IP별 제한: 1분에 200회
  IP: {
    ttl: 60,
    limit: 200,
    keyGenerator: (request: any) => {
      const ip = request.headers['x-forwarded-for']?.split(',')[0] ||
                 request.headers['x-real-ip'] ||
                 request.connection?.remoteAddress ||
                 request.socket?.remoteAddress ||
                 request.ip ||
                 'unknown';
      return `ip:${ip}`;
    },
  },
  
  // 사용자별 제한: 1분에 300회
  USER: {
    ttl: 60,
    limit: 300,
    keyGenerator: (request: any) => {
      const userId = request.user?.id || 'anonymous';
      return `user:${userId}`;
    },
  },
  
  // 파트너별 제한: 1분에 1000회
  PARTNER: {
    ttl: 60,
    limit: 1000,
    keyGenerator: (request: any) => {
      const partnerId = request.partnerId || request.user?.partnerId || 'unknown';
      return `partner:${partnerId}`;
    },
  },
  
  // 로그인 시도 제한: 5분에 5회
  LOGIN: {
    ttl: 300,
    limit: 5,
    keyGenerator: (request: any) => {
      const ip = request.headers['x-forwarded-for']?.split(',')[0] ||
                 request.headers['x-real-ip'] ||
                 request.connection?.remoteAddress ||
                 request.socket?.remoteAddress ||
                 request.ip ||
                 'unknown';
      return `login:${ip}`;
    },
  },
  
  // 비밀번호 재설정 제한: 1시간에 3회
  PASSWORD_RESET: {
    ttl: 3600,
    limit: 3,
    keyGenerator: (request: any) => {
      const ip = request.headers['x-forwarded-for']?.split(',')[0] ||
                 request.headers['x-real-ip'] ||
                 request.connection?.remoteAddress ||
                 request.socket?.remoteAddress ||
                 request.ip ||
                 'unknown';
      return `password_reset:${ip}`;
    },
  },
} as const;
