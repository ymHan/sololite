/**
 * Redis 설정
 */

export const redisConfig = {
  // Redis 서버 연결 설정
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  
  // 연결 설정
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  
  // 워커 레지스트리 설정
  workerRegistry: {
    keyPrefix: 'fos:worker:',
    heartbeatTtl: parseInt(process.env.REDIS_HEARTBEAT_TTL || '30'), // 30초
    heartbeatInterval: parseInt(process.env.REDIS_HEARTBEAT_INTERVAL || '15000'), // 15초
    registrationRetryDelay: parseInt(process.env.REDIS_RETRY_DELAY || '5000'), // 5초
    maxRegistrationRetries: parseInt(process.env.REDIS_MAX_RETRIES || '3'),
  },
  
  // 클러스터 설정
  cluster: {
    enabled: process.env.REDIS_CLUSTER_ENABLED === 'true',
    nodes: process.env.REDIS_CLUSTER_NODES?.split(',') || [],
  },
  
  // Sentinel 설정
  sentinel: {
    enabled: process.env.REDIS_SENTINEL_ENABLED === 'true',
    masterName: process.env.REDIS_SENTINEL_MASTER_NAME || 'mymaster',
    sentinels: process.env.REDIS_SENTINEL_HOSTS?.split(',') || [],
  },
  
  // SSL 설정
  ssl: {
    enabled: process.env.REDIS_SSL_ENABLED === 'true',
    ca: process.env.REDIS_SSL_CA,
    cert: process.env.REDIS_SSL_CERT,
    key: process.env.REDIS_SSL_KEY,
  },
  
  // 모니터링 설정
  monitoring: {
    enabled: process.env.REDIS_MONITORING_ENABLED === 'true',
    metricsInterval: parseInt(process.env.REDIS_METRICS_INTERVAL || '60000'), // 1분
  },
};
