export type NodeEnv = 'development' | 'production' | 'test';
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface ServerConfig {
  nodeEnv: NodeEnv;
  httpPort: number;
  logLevel: LogLevel;
}

export interface DbConfig {
  host: string; // VRRP/VIP (write 기본)
  port: number; // write 포트 (기본 5432)
  readHost: string; // VRRP/VIP (read 기본: host와 동일)
  readPort: number; // read 포트 (기본 6432)
  user: string;
  pass: string;
  name: string;
  schema?: string | null; // 데이터베이스 스키마 (기본: public)
  ssl?: boolean;
}

export interface RedisConfig {
  host: string;
  port: number;
  db: number;
  password?: string | null;
  prefix?: string;
}

export interface JwtConfig {
  issuer: string;
  audience: string;
  accessTtlSec: number;
  refreshTtlSec: number;
  privateKeyPath: string;
  publicKeyPath: string;
  alg: 'RS256' | 'RS384' | 'RS512';
}

export interface CorsConfig {
  enabled: boolean;
  origin: string | string[] | boolean | ((origin: string, callback: (err: Error | null, allow?: boolean) => void) => void);
  methods: string[];
  allowedHeaders: string[];
  exposedHeaders: string[];
  credentials: boolean;
  maxAge: number;
  preflightContinue: boolean;
  optionsSuccessStatus: number;
}
