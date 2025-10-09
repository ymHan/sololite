import { Injectable, LoggerService, LogLevel } from '@nestjs/common';
import * as winston from 'winston';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WinstonLoggerService implements LoggerService {
  private readonly logger: winston.Logger;

  constructor(private readonly configService: ConfigService) {
    const nodeEnv = this.configService.get('NODE_ENV', 'development');
    const serviceName = this.configService.get('SERVICE_NAME', 'unknown');

    // 로그 레벨 설정
    const logLevel = nodeEnv === 'production' ? 'info' : 'debug';

    // Winston 포맷터 설정
    const logFormat = winston.format.combine(
      winston.format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss.SSS',
      }),
      winston.format.errors({ stack: true }),
      winston.format.json(),
      winston.format.printf(({ timestamp, level, message, service, context, stack, ...meta }) => {
        const logObject = {
          timestamp,
          level,
          service: service || serviceName,
          context: context || 'Application',
          message,
          ...(stack ? { stack } : {}),
          ...(Object.keys(meta).length > 0 && { meta }),
        };
        return JSON.stringify(logObject);
      }),
    );

    // 콘솔 출력용 포맷 (개발 환경)
    const consoleFormat = winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({
        format: 'HH:mm:ss.SSS',
      }),
      winston.format.printf(({ timestamp, level, message, context, service }) => {
        return `${timestamp} [${service}] ${level}: ${context ? `[${context}] ` : ''}${message}`;
      }),
    );

    // Winston 로거 생성
    this.logger = winston.createLogger({
      level: logLevel,
      format: logFormat,
      defaultMeta: { service: serviceName },
      transports: [
        // 콘솔 출력
        new winston.transports.Console({
          format: nodeEnv === 'development' ? consoleFormat : logFormat,
        }),
        
        // 파일 출력 (프로덕션)
        ...(nodeEnv === 'production' ? [
          new winston.transports.File({
            filename: `logs/${serviceName}-error.log`,
            level: 'error',
            maxsize: 5242880, // 5MB
            maxFiles: 5,
          }),
          new winston.transports.File({
            filename: `logs/${serviceName}-combined.log`,
            maxsize: 5242880, // 5MB
            maxFiles: 5,
          }),
        ] : []),
      ],
    });
  }

  log(message: any, context?: string): void {
    this.logger.info(message, { context });
  }

  error(message: any, trace?: string, context?: string): void {
    this.logger.error(message, { context, stack: trace });
  }

  warn(message: any, context?: string): void {
    this.logger.warn(message, { context });
  }

  debug(message: any, context?: string): void {
    this.logger.debug(message, { context });
  }

  verbose(message: any, context?: string): void {
    this.logger.verbose(message, { context });
  }

  // Winston 전용 메서드들
  info(message: any, meta?: any, context?: string): void {
    this.logger.info(message, { context, ...meta });
  }

  http(message: any, meta?: any, context?: string): void {
    this.logger.http(message, { context, ...meta });
  }

  // 구조화된 로깅을 위한 헬퍼 메서드
  logWithMeta(level: LogLevel, message: string, meta: any, context?: string): void {
    (this.logger as any)[level](message, { context, ...meta });
  }

  // 요청/응답 로깅을 위한 헬퍼 메서드
  logRequest(req: any, context?: string): void {
    this.logger.info('HTTP Request', {
      context: context || 'HTTP',
      method: req.method,
      url: req.url,
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      userId: req.user?.id,
    });
  }

  logResponse(req: any, res: any, context?: string): void {
    this.logger.info('HTTP Response', {
      context: context || 'HTTP',
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      responseTime: res.responseTime,
      userId: req.user?.id,
    });
  }

  // 데이터베이스 쿼리 로깅을 위한 헬퍼 메서드
  logQuery(query: string, parameters?: any[], context?: string): void {
    this.logger.debug('Database Query', {
      context: context || 'Database',
      query,
      parameters,
    });
  }

  // 비즈니스 로직 로깅을 위한 헬퍼 메서드
  logBusinessEvent(event: string, data: any, context?: string): void {
    this.logger.info('Business Event', {
      context: context || 'Business',
      event,
      data,
    });
  }

  // 에러 로깅을 위한 헬퍼 메서드
  logError(error: Error, context?: string, meta?: any): void {
    this.logger.error('Application Error', {
      context: context || 'Error',
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
      ...meta,
    });
  }
}
