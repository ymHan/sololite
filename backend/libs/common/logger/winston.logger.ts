// libs/common/logger/winston.logger.ts
import os from 'os';
import winston from 'winston';

const svc = process.env.npm_package_name ?? 'api-queue-service';
const env = process.env.NODE_ENV ?? 'development';

const jsonFormat = winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
  const base: Record<string, unknown> = {
    ts: timestamp,
    level,
    msg: typeof message === 'string' ? message : undefined,
    ...(typeof message === 'object' && message ? message : {}),
    ...meta,
    svc,
    env,
    host: os.hostname(),
    pid: process.pid,
  };
  if (stack) base.stack = stack;
  return JSON.stringify(base);
});

export const winstonLoggerOptions: winston.LoggerOptions = {
  level: process.env.LOG_LEVEL ?? 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    jsonFormat, // <- 모든 로그를 JSON 한 줄로
  ),
  transports: [new winston.transports.Console()],
  handleExceptions: true,
  handleRejections: true,
};
