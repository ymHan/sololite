// libs/common/logger/config/environment.config.ts

export interface LoggerEnvironmentConfig {
  env: string;
  serviceName: string;
  logLevel: string;
  format: 'json' | 'human';
  enableColors: boolean;
  enableTimestamp: boolean;
  timestampFormat: string;
}

export const getLoggerEnvironmentConfig = (): LoggerEnvironmentConfig => {
  const env = process.env.NODE_ENV ?? 'development';
  const serviceName = process.env.SERVICE_NAME ?? process.env.npm_package_name ?? 'unknown-service';
  
  // 환경별 기본 설정
  const configs: Record<string, Partial<LoggerEnvironmentConfig>> = {
    development: {
      logLevel: 'debug',
      format: 'human',
      enableColors: true,
      enableTimestamp: true,
      timestampFormat: 'YYYY-MM-DD HH:mm:ss',
    },
    staging: {
      logLevel: 'info',
      format: 'json',
      enableColors: false,
      enableTimestamp: true,
      timestampFormat: 'iso',
    },
    production: {
      logLevel: 'warn',
      format: 'json',
      enableColors: false,
      enableTimestamp: true,
      timestampFormat: 'iso',
    },
  };

  const defaultConfig: LoggerEnvironmentConfig = {
    env,
    serviceName,
    logLevel: process.env.LOG_LEVEL ?? configs[env]?.logLevel ?? 'info',
    format: configs[env]?.format ?? 'json',
    enableColors: configs[env]?.enableColors ?? false,
    enableTimestamp: configs[env]?.enableTimestamp ?? true,
    timestampFormat: configs[env]?.timestampFormat ?? 'iso',
  };

  return defaultConfig;
};

// 환경별 로그 레벨 우선순위
export const getLogLevelPriority = (): string => {
  const config = getLoggerEnvironmentConfig();
  
  // 환경변수 > 환경별 기본값 > fallback
  return process.env.LOG_LEVEL ?? config.logLevel ?? 'info';
};

// 서비스별 로그 레벨 오버라이드
export const getServiceLogLevel = (serviceName: string): string => {
  const envVar = process.env[`${serviceName.toUpperCase()}_LOG_LEVEL`];
  if (envVar) return envVar;
  
  return getLogLevelPriority();
};
