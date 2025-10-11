/**
 * Scalar API Reference 커스터마이징 설정
 * 현대적이고 아름다운 API 문서 UI
 */

export const SCALAR_THEME_CONFIG = {
  // 다크모드 기본 활성화
  darkMode: true,

  // 레이아웃 설정
  layout: 'modern' as const,

  // 색상 테마 (Modern Purple/Blue)
  theme: {
    colors: {
      // Primary 색상 (보라-파랑 그라디언트)
      primary: '#667eea',
      secondary: '#764ba2',

      // 배경색
      background: {
        1: '#0f172a', // 다크 배경
        2: '#1e293b',
        3: '#334155',
      },

      // 텍스트 색상
      text: {
        1: '#f1f5f9',
        2: '#cbd5e1',
        3: '#94a3b8',
      },

      // 강조색
      accent: {
        1: '#667eea',
        2: '#764ba2',
        3: '#a78bfa',
      },

      // HTTP Method 색상
      get: '#3b82f6',
      post: '#10b981',
      put: '#f59e0b',
      delete: '#ef4444',
      patch: '#8b5cf6',
    },

    // 폰트 설정
    fonts: {
      base: "'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      code: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
    },

    // Border Radius
    borderRadius: {
      base: '12px',
      lg: '16px',
      full: '9999px',
    },
  },

  // 사이드바 설정
  sidebar: {
    show: true,
    width: 320,
  },

  // 검색 기능
  search: {
    hotkey: '/',
    placeholder: 'API 검색... (키보드: /)',
  },

  // Try it out 기능
  tryItOut: {
    enabled: true,
    showRequestHeaders: true,
    showResponseHeaders: true,
  },

  // 코드 예시
  codeExamples: {
    languages: ['javascript', 'typescript', 'python', 'curl', 'php', 'java'],
    showLineNumbers: true,
    theme: 'dracula',
  },
};

/**
 * Scalar 커스텀 CSS (추가 스타일링)
 */
export const SCALAR_CUSTOM_CSS = `
  /* 메인 컨테이너 그라디언트 배경 */
  .scalar-app {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important;
  }

  /* 사이드바 스타일링 */
  .scalar-sidebar {
    background: rgba(30, 41, 59, 0.95) !important;
    backdrop-filter: blur(10px);
    border-right: 1px solid rgba(102, 126, 234, 0.2) !important;
  }

  /* 엔드포인트 카드 */
  .scalar-card {
    background: rgba(255, 255, 255, 0.05) !important;
    border: 1px solid rgba(102, 126, 234, 0.2) !important;
    border-radius: 12px !important;
    backdrop-filter: blur(10px);
    transition: all 0.3s ease !important;
  }

  .scalar-card:hover {
    border-color: rgba(102, 126, 234, 0.6) !important;
    box-shadow: 0 8px 32px rgba(102, 126, 234, 0.2) !important;
    transform: translateY(-2px);
  }

  /* HTTP Method 뱃지 */
  .scalar-badge-get {
    background: linear-gradient(135deg, #3b82f6, #2563eb) !important;
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3) !important;
  }

  .scalar-badge-post {
    background: linear-gradient(135deg, #10b981, #059669) !important;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3) !important;
  }

  .scalar-badge-put {
    background: linear-gradient(135deg, #f59e0b, #d97706) !important;
    box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3) !important;
  }

  .scalar-badge-delete {
    background: linear-gradient(135deg, #ef4444, #dc2626) !important;
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3) !important;
  }

  /* 제목 스타일 */
  h1, h2, h3 {
    background: linear-gradient(135deg, #667eea 0%, #a78bfa 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    font-weight: 800 !important;
  }

  /* 버튼 스타일 */
  button, .scalar-button {
    border-radius: 8px !important;
    font-weight: 600 !important;
    transition: all 0.2s ease !important;
  }

  .scalar-button-primary {
    background: linear-gradient(135deg, #667eea, #764ba2) !important;
    border: none !important;
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3) !important;
  }

  .scalar-button-primary:hover {
    background: linear-gradient(135deg, #764ba2, #667eea) !important;
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4) !important;
    transform: translateY(-2px);
  }

  /* 코드 블록 */
  pre, code {
    background: rgba(15, 23, 42, 0.8) !important;
    border-radius: 8px !important;
    border: 1px solid rgba(102, 126, 234, 0.2) !important;
  }

  /* 입력 필드 */
  input, textarea, select {
    background: rgba(255, 255, 255, 0.05) !important;
    border: 2px solid rgba(102, 126, 234, 0.2) !important;
    border-radius: 8px !important;
    color: #f1f5f9 !important;
    transition: all 0.2s ease !important;
  }

  input:focus, textarea:focus, select:focus {
    border-color: #667eea !important;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.2) !important;
    outline: none !important;
  }

  /* 스크롤바 */
  ::-webkit-scrollbar {
    width: 12px;
    height: 12px;
  }

  ::-webkit-scrollbar-track {
    background: rgba(30, 41, 59, 0.5);
    border-radius: 10px;
  }

  ::-webkit-scrollbar-thumb {
    background: linear-gradient(135deg, #667eea, #764ba2);
    border-radius: 10px;
    border: 2px solid rgba(30, 41, 59, 0.5);
  }

  ::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(135deg, #764ba2, #a78bfa);
  }

  /* 로딩 애니메이션 */
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }

  .scalar-loading {
    animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  }

  /* 성공/에러 메시지 */
  .scalar-success {
    background: linear-gradient(135deg, #10b981, #059669) !important;
    border-radius: 8px;
    padding: 12px 20px;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
  }

  .scalar-error {
    background: linear-gradient(135deg, #ef4444, #dc2626) !important;
    border-radius: 8px;
    padding: 12px 20px;
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
  }

  /* 토글 스위치 */
  .scalar-toggle {
    background: rgba(102, 126, 234, 0.2) !important;
    border-radius: 999px !important;
  }

  .scalar-toggle-active {
    background: linear-gradient(135deg, #667eea, #764ba2) !important;
  }

  /* 테이블 */
  table {
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid rgba(102, 126, 234, 0.2);
  }

  th {
    background: rgba(102, 126, 234, 0.1) !important;
    font-weight: 700 !important;
    color: #a78bfa !important;
  }

  tr:hover {
    background: rgba(102, 126, 234, 0.05) !important;
  }

  /* 반응형 디자인 */
  @media (max-width: 768px) {
    .swagger-ui .wrapper {
      padding: 20px 10px;
    }
    
    .swagger-ui .information-container {
      padding: 20px;
    }
  }
`;
