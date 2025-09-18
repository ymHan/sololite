# SoliLite Scripts

이 디렉토리는 SoliLite 프로젝트의 실행 스크립트들을 포함합니다.

## 📁 스크립트 목록

### 환경별 시작 스크립트
- `start-env.sh` - 환경별 서비스 시작 (통합 스크립트)
- `start-dev.sh` - 개발 환경 시작
- `start-prod.sh` - 프로덕션 환경 시작

### 서비스 관리 스크립트
- `start-all.sh` - 모든 서비스 시작
- `stop-all.sh` - 모든 서비스 중지

### 배포 스크립트
- `deploy-production.sh` - 프로덕션 배포
- `production-start.sh` - 프로덕션 시작
- `setup-env.sh` - 환경 설정

## 🚀 사용 방법

### 루트에서 편의 스크립트 사용:
```bash
# 개발 환경 (기본)
./start.sh

# 특정 환경
./start.sh development
./start.sh production
./start.sh test
./start.sh staging

# 서비스 중지
./stop.sh

# 개발 환경 (단축)
./dev.sh

# 프로덕션 환경 (단축)
./prod.sh
```

### scripts 디렉토리에서 직접 사용:
```bash
cd scripts

# 환경별 시작
./start-env.sh development
./start-env.sh production

# 모든 서비스 시작/중지
./start-all.sh
./stop-all.sh
```

## 📋 환경 목록

- `development` - 개발 환경
- `production` - 프로덕션 환경
- `test` - 테스트 환경
- `staging` - 스테이징 환경

## 🚀 PM2 관리 (권장)

PM2는 프로세스 관리자로 더 안정적이고 편리한 서비스 관리가 가능합니다.

### PM2 스크립트
- `pm2-start.sh` - PM2로 모든 서비스 시작
- `pm2-stop.sh` - PM2로 모든 서비스 중지
- `pm2-status.sh` - PM2 서비스 상태 확인
- `pm2-restart.sh` - PM2로 모든 서비스 재시작

### PM2 사용법
```bash
# 개발 환경으로 시작
./pm2-start.sh development

# 프로덕션 환경으로 시작
./pm2-start.sh production

# 서비스 상태 확인
./pm2-status.sh

# 서비스 중지
./pm2-stop.sh

# 서비스 재시작
./scripts/pm2-restart.sh
```

### PM2 직접 명령어
```bash
# 상태 확인
pm2 status

# 로그 확인
pm2 logs

# 특정 서비스 재시작
pm2 restart api-gateway

# 특정 서비스 중지
pm2 stop api-gateway

# 모니터링 대시보드
pm2 monit
```

### PM2 장점
- 자동 프로세스 관리
- 크래시 시 자동 재시작
- 로그 로테이션
- 모니터링 대시보드
- 환경별 설정 관리
- 클러스터 모드 지원
