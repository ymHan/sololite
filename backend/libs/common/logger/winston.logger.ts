// libs/common/logger/winston.logger.ts
import os from 'os';
import winston from 'winston';
import { getLoggerEnvironmentConfig, getServiceLogLevel } from './config/environment.config';

// JSON 로그 포맷
const createJsonFormat = (serviceName: string, env: string) => {
  return winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
    const base: Record<string, unknown> = {
      ts: timestamp,
      level,
      msg: typeof message === 'string' ? message : undefined,
      ...(typeof message === 'object' && message ? message : {}),
      ...meta,
      svc: serviceName,
      env,
      host: os.hostname(),
      pid: process.pid,
    };
    if (stack) base.stack = stack;
    return JSON.stringify(base);
  });
};

// 사람이 읽기 쉬운 포맷
const createHumanFormat = (timestampFormat: string) => {
  return winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: timestampFormat }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
      return `${timestamp} [${level}]: ${message}${metaStr}`;
    })
  );
};

// 환경별 포맷 설정
const createFormat = (config: ReturnType<typeof getLoggerEnvironmentConfig>) => {
  if (config.format === 'human') {
    return createHumanFormat(config.timestampFormat);
  }
  
  // JSON 포맷
  const jsonFormat = createJsonFormat(config.serviceName, config.env);
  return winston.format.combine(
    winston.format.timestamp(),
    jsonFormat
  );
};

// 기본 winston 설정
export const getWinstonLoggerOptions = (): winston.LoggerOptions => {
  const config = getLoggerEnvironmentConfig();
  const logLevel = getServiceLogLevel(config.serviceName);
  
  return {
    level: logLevel,
    format: createFormat(config),
    transports: [new winston.transports.Console()],
    handleExceptions: true,
    handleRejections: true,
    // 프로덕션 환경에서 추가 설정
    ...(config.env === 'production' && {
      exitOnError: false,
      silent: false,
    }),
  };
};

// 기존 호환성을 위한 export
export const winstonLoggerOptions = getWinstonLoggerOptions();
