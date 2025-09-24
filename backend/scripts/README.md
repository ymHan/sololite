# SoloLite Backend Scripts

이 디렉토리는 SoloLite 백엔드 서비스 관리를 위한 스크립트들을 포함합니다.

## 📋 스크립트 목록

### 🚀 서비스 관리
- **`service-manager.sh`** - 통합 서비스 관리 스크립트
  - 사용법: `./service-manager.sh [start|stop|restart|status] [dev|prod]`
  - 개발 모드: Hot Reload (nx serve)
  - 프로덕션 모드: PID 파일 관리
  - 모든 서비스의 시작/중지/재시작/상태확인

### 🔐 보안 및 키 관리
- **`create-api-key.sh`** - API 키 생성 스크립트
  - 새로운 API 키 생성 및 데이터베이스 삽입용 SQL 제공
  - SHA-256 해싱 및 스코프 설정

- **`encrypt-env.sh`** - 환경변수 암호화
  - `.env.local`, `.env.production` 파일 암호화
  - OpenSSL AES-256-CBC 사용

- **`decrypt-env.sh`** - 환경변수 복호화
  - 암호화된 환경변수 파일 복호화
  - `.env.key` 파일 필요

- **`rotate-keys.sh`** - 키 로테이션
  - 환경변수 암호화 키 로테이션
  - 기존 키 백업 및 새 키 생성

- **`backup-env.sh`** - 환경변수 백업
  - `.env.local`, `.env.production`, `.env.key` 파일 백업
  - 타임스탬프가 포함된 백업 파일 생성
  - 자동 권한 설정 (600)

- **`restore-env.sh`** - 환경변수 복원
  - 백업된 환경변수 파일 복원 도구
  - 대화형 복원 모드 지원


## 🎯 사용 예시

### 서비스 관리
```bash
# 개발 모드로 모든 서비스 시작
./service-manager.sh start dev

# 프로덕션 모드로 모든 서비스 시작
./service-manager.sh start prod

# 서비스 상태 확인
./service-manager.sh status

# 모든 서비스 중지
./service-manager.sh stop dev
```

### API 키 생성
```bash
# 새로운 API 키 생성
./create-api-key.sh

# 파트너용 API 키 생성
./create-api-key.sh partner "My Partner Key" "read,write"
```

### 환경변수 암호화
```bash
# 환경변수 암호화
./encrypt-env.sh

# 환경변수 복호화
./decrypt-env.sh

# 키 로테이션
ROTATE_ENV=production ./rotate-keys.sh
```

### 환경변수 백업 및 복원
```bash
# 환경변수 백업
./backup-env.sh

# 백업 파일 목록 확인
./restore-env.sh

# 특정 백업으로 복원
cp backups/env-backups/.env.local.backup.20250924_110022 .env.local
cp backups/env-backups/.env.production.backup.20250924_110022 .env.production
```

## 📚 문서

- **`deployment-guide.md`** - 배포 가이드
- **`key-management.md`** - 키 관리 가이드
- **`secrets-manager.md`** - 시크릿 관리 가이드
- **`secrets-strategy.md`** - 시크릿 전략 가이드

## ⚠️ 주의사항

1. **권한**: 모든 스크립트는 실행 권한이 필요합니다 (`chmod +x`)
2. **환경변수**: 일부 스크립트는 `.env.local` 파일이 필요합니다
3. **의존성**: 프로덕션 모드는 PID 파일 관리 방식을 사용합니다
4. **백업**: 키 로테이션 전에 기존 키를 백업하세요

## 🔧 문제 해결

### 서비스가 시작되지 않는 경우
```bash
# 프로세스 상태 확인
./service-manager.sh status

# 강제 정리 후 재시작
pkill -f "nx serve api-"
./service-manager.sh start dev
```

### 환경변수 문제
```bash
# 환경변수 파일 확인
ls -la .env*

# 복호화 시도
./decrypt-env.sh
```

### 프로덕션 모드 문제
```bash
# PID 파일 확인
ls -la .pids/

# 로그 확인
tail -f logs/*.log

# 강제 정리 후 재시작
./service-manager.sh stop prod
./service-manager.sh start prod
```
