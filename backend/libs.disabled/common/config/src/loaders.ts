import { ServerConfig, DbConfig, RedisConfig, JwtConfig, NodeEnv, LogLevel } from './types';

/** string 유니온용 안전 파서 */
function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** 서버 공통 로더 */
export const serverLoader = (): ServerConfig => ({
  nodeEnv: pickEnum<NodeEnv>(
    process.env.NODE_ENV,
    ['development', 'production', 'test'] as const,
    'development',
  ),
  httpPort: Number(process.env.PORT ?? 3000),
  logLevel: pickEnum<LogLevel>(
    process.env.LOG_LEVEL,
    ['error', 'warn', 'info', 'debug'] as const,
    'info',
  ),
});

/** DB 로더(prefix 예: 'ADMIN' | 'AUTH' | 'CAMERA') */
export const dbLoader = (
  prefix: string,
  defaults?: { schema?: string; ssl?: boolean },
): { db: DbConfig } => {
  const g = (k: string) => process.env[`${prefix}_DB_${k}`];
  const host = g('HOST') ?? '127.0.0.1';
  const readHost = g('READ_HOST') ?? host; // 미지정 시 HOST 재사용

  return {
    db: {
      host,
      port: Number(g('PORT') ?? 5432), // write
      readHost,
      readPort: Number(g('READ_PORT') ?? 6432), // read
      user: g('USER') ?? `${prefix.toLowerCase()}_svc`,
      pass: g('PASS') ?? '',
      name: g('NAME') ?? `hogak_${prefix.toLowerCase()}_service`,
      schema: g('SCHEMA') ?? defaults?.schema ?? undefined,
      ssl: (g('SSL') ?? String(defaults?.ssl ?? false)) === 'true',
    },
  };
};

/** Redis 로더(REDIS_* 공통 사용, key prefix는 서비스별 기본값 전달) */
export const redisLoader = (defaultPrefix: string): { redis?: RedisConfig } => {
  if (!process.env.REDIS_HOST) return { redis: undefined };
  return {
    redis: {
      host: process.env.REDIS_HOST!,
      port: Number(process.env.REDIS_PORT ?? 6379),
      db: Number(process.env.REDIS_DB ?? 0),
      password: process.env.REDIS_PASSWORD ?? null,
      prefix: process.env.REDIS_PREFIX ?? defaultPrefix,
    },
  };
};

/** JWT 로더(auth 서비스 등) */
export const jwtLoader = (): { jwt: JwtConfig } => ({
  jwt: {
    issuer: process.env.JWT_ISSUER ?? 'hogak-auth',
    audience: process.env.JWT_AUDIENCE ?? 'hogak-clients',
    accessTtlSec: Number(process.env.ACCESS_TOKEN_TTL ?? 3600),
    refreshTtlSec: Number(process.env.REFRESH_TOKEN_TTL ?? 1209600),
    privateKeyPath: process.env.JWT_PRIVATE_KEY_PATH ?? 'certs/jwtRS256.key',
    publicKeyPath: process.env.JWT_PUBLIC_KEY_PATH ?? 'certs/jwtRS256.key.pub',
    alg: pickEnum<JwtConfig['alg']>(
      process.env.JWT_ALG,
      ['RS256', 'RS384', 'RS512'] as const,
      'RS256',
    ),
  },
});
