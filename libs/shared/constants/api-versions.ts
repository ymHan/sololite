/**
 * API 버전 관리 상수
 */
export const API_VERSIONS = {
  V1: 'v1',
  // V2: 'v2',  // 🚧 V2는 아직 개발 예정
  LATEST: 'v1',
} as const;

/**
 * API 버전별 정보
 */
export const API_VERSION_INFO = {
  [API_VERSIONS.V1]: {
    version: '1.0.0',
    releaseDate: '2024-01-01',
    status: 'stable',
    description: '초기 안정 버전',
    deprecationDate: null as string | null,
    sunsetDate: null as string | null,
    features: [
      '사용자 인증 및 권한 관리',
      '카메라 모델 및 디바이스 관리',
      '파일 업로드 및 관리',
      '미디어 라우터 기능',
      '파트너 관리',
      '관리자 기능',
      'WZA 모니터링',
      'BullMQ 큐 관리',
    ],
    breakingChanges: [],
    migrationGuide: null as string | null,
  },
  // 🚧 V2는 아직 개발 예정
  // [API_VERSIONS.V2]: {
  //   version: '2.0.0',
  //   releaseDate: '2024-06-01',
  //   status: 'development',
  //   description: '차세대 API 버전 (개발 중)',
  //   deprecationDate: null as string | null,
  //   sunsetDate: null as string | null,
  //   features: [
  //     'GraphQL 지원',
  //     '실시간 알림 (WebSocket)',
  //     '고급 분석 및 리포팅',
  //     '마이크로서비스 오케스트레이션',
  //     'AI 기반 카메라 분석',
  //   ],
  //   breakingChanges: [
  //     '인증 방식 변경 (OAuth 2.0)',
  //     '응답 형식 변경',
  //     '일부 엔드포인트 경로 변경',
  //   ],
  //   migrationGuide: '/docs/migration/v1-to-v2',
  // },
} as const;

/**
 * API 버전별 엔드포인트 경로
 */
export const API_ENDPOINTS = {
  [API_VERSIONS.V1]: {
    auth: '/api/v1/auth',
    admin: '/api/v1/admin',
    camera: '/api/v1/camera',
    partner: '/api/v1/partner',
    fileUpload: '/api/v1/files',
    mediaRouter: '/api/v1/media-router',
    wzaMonitor: '/api/v1/wza-monitor',
    bullmq: '/api/v1/bullmq',
    health: '/api/v1/health',
    docs: '/api/docs/v1',
  },
  // 🚧 V2는 아직 개발 예정
  // [API_VERSIONS.V2]: {
  //   auth: '/api/v2/auth',
  //   admin: '/api/v2/admin',
  //   camera: '/api/v2/camera',
  //   partner: '/api/v2/partner',
  //   fileUpload: '/api/v2/files',
  //   mediaRouter: '/api/v2/media-router',
  //   wzaMonitor: '/api/v2/wza-monitor',
  //   bullmq: '/api/v2/bullmq',
  //   health: '/api/v2/health',
  //   docs: '/api/docs/v2',
  //   graphql: '/api/v2/graphql',
  //   websocket: '/api/v2/ws',
  // },
} as const;

/**
 * API 버전별 호환성 정보
 */
export const API_COMPATIBILITY = {
  [API_VERSIONS.V1]: {
    supported: true,
    deprecated: false,
    endOfLife: null as string | null,
    securityUpdates: true,
    featureUpdates: false,
    bugFixes: true,
  },
  // 🚧 V2는 아직 개발 예정
  // [API_VERSIONS.V2]: {
  //   supported: false,
  //   deprecated: false,
  //   endOfLife: null as string | null,
  //   securityUpdates: false,
  //   featureUpdates: true,
  //   bugFixes: true,
  // },
} as const;

/**
 * API 버전별 제한사항
 */
export const API_LIMITS = {
  [API_VERSIONS.V1]: {
    rateLimit: {
      requests: 1000,
      window: '1h',
    },
    payloadSize: '10MB',
    timeout: 30000,
    maxConnections: 100,
  },
  // 🚧 V2는 아직 개발 예정
  // [API_VERSIONS.V2]: {
  //   rateLimit: {
  //     requests: 2000,
  //     window: '1h',
  //   },
  //   payloadSize: '50MB',
  //   timeout: 60000,
  //   maxConnections: 200,
  // },
} as const;

/**
 * API 버전별 보안 정책
 */
export const API_SECURITY = {
  [API_VERSIONS.V1]: {
    authentication: ['JWT', 'API_KEY'],
    authorization: ['RBAC'],
    encryption: ['TLS 1.2'],
    cors: true,
    rateLimit: true,
    auditLog: true,
  },
  // 🚧 V2는 아직 개발 예정
  // [API_VERSIONS.V2]: {
  //   authentication: ['JWT', 'API_KEY', 'OAuth2'],
  //   authorization: ['RBAC', 'ABAC'],
  //   encryption: ['TLS 1.3'],
  //   cors: true,
  //   rateLimit: true,
  //   auditLog: true,
  //   mfa: true,
  // },
} as const;
