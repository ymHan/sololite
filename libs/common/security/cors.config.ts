import { ConfigService } from '@nestjs/config';

/**
 * 공통 CORS 설정 유틸리티
 * 
 * 모든 서비스에서 일관된 CORS 정책을 적용하기 위한 공통 설정입니다.
 * 보안을 강화하고 환경변수 기반으로 동적 설정을 지원합니다.
 */
export class CorsConfig {
  /**
   * 표준 CORS 설정 생성
   * @param configService - ConfigService 인스턴스
   * @returns CORS 설정 객체
   */
  static createStandardConfig(configService: ConfigService) {
    return {
      origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        // 허용된 오리진 목록 가져오기
        const allowedOrigins = this.getAllowedOrigins(configService);
        
        // 개발 환경에서는 localhost 허용
        const isDevelopment = configService.get('NODE_ENV') !== 'production';
        
        // origin이 없거나 (서버-to-서버 통신) 허용된 목록에 있으면 통과
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else if (isDevelopment && origin?.startsWith('http://localhost:')) {
          // 개발 환경에서 localhost 포트는 허용
          callback(null, true);
        } else {
          // 그 외의 경우 거부
          callback(new Error(`Origin ${origin} not allowed by CORS policy`), false);
        }
      },
      credentials: configService.get('CORS_CREDENTIALS', true),
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'X-API-Key',
        'X-Client-Version',
        'Accept',
        'Origin'
      ],
      exposedHeaders: [
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
        'X-Request-ID'
      ],
      maxAge: 86400, // 24시간 preflight 캐시
    };
  }

  /**
   * 허용된 오리진 목록 가져오기
   * @param configService - ConfigService 인스턴스
   * @returns 허용된 오리진 배열
   */
  private static getAllowedOrigins(configService: ConfigService): string[] {
    // CORS_ORIGINS 환경변수에서 가져오기 (쉼표로 구분)
    const corsOrigins = configService.get('CORS_ORIGINS');
    if (corsOrigins) {
      return corsOrigins.split(',').map((origin: string) => origin.trim());
    }

    // CORS_ORIGIN 환경변수에서 가져오기 (단일 값)
    const corsOrigin = configService.get('CORS_ORIGIN');
    if (corsOrigin) {
      return [corsOrigin];
    }

    // 기본값: localhost (개발 환경)
    return ['http://localhost:3000'];
  }

  /**
   * 엄격한 CORS 설정 생성 (프로덕션용)
   * @param configService - ConfigService 인스턴스
   * @returns 엄격한 CORS 설정 객체
   */
  static createStrictConfig(configService: ConfigService) {
    const allowedOrigins = this.getAllowedOrigins(configService);
    
    return {
      origin: allowedOrigins, // 동적 검증 대신 고정 배열 사용
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-API-Key'
      ],
      exposedHeaders: [
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining'
      ],
      maxAge: 3600, // 1시간 preflight 캐시
    };
  }

  /**
   * 개발 환경용 관대한 CORS 설정 생성
   * @param configService - ConfigService 인스턴스
   * @returns 개발용 CORS 설정 객체
   */
  static createDevelopmentConfig(configService: ConfigService) {
    return {
      origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        // 개발 환경에서는 localhost와 허용된 도메인 모두 허용
        if (!origin || 
            origin.startsWith('http://localhost:') || 
            origin.startsWith('https://localhost:') ||
            this.getAllowedOrigins(configService).includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Development CORS: Origin ${origin} not allowed`), false);
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'X-API-Key',
        'X-Client-Version',
        'Accept',
        'Origin',
        'Cache-Control',
        'X-Requested-With'
      ],
      exposedHeaders: [
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
        'X-Request-ID',
        'X-Response-Time'
      ],
      maxAge: 86400, // 24시간
    };
  }
}
