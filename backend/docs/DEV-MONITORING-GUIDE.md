# 🔍 개발 중 모니터링 가이드

**작성일**: 2025년 10월 9일  
**목적**: 로컬 개발 환경에서 실시간 모니터링 방법

---

## 📊 빠른 시작

### 1️⃣ Docker 환경 확인

```bash
# Docker 컨테이너 상태
docker ps --filter "name=sololite"

# 예상 결과:
# sololite-postgres-master: Up X hours (healthy) ✅
# sololite-redis: Up X hours (healthy) ✅
```

### 2️⃣ 데이터베이스 연결 정보

```bash
📦 PostgreSQL Master (Write)
   Host: localhost
   Port: 5432
   User: postgres
   Password: postgres123
   
데이터베이스 목록:
   ├─ auth_service ✅
   ├─ admin_service ✅
   ├─ camera_service ✅
   ├─ partner_service ✅
   ├─ bullmq_service ✅
   ├─ wza_service ✅
   ├─ file_upload_service ✅
   └─ saga_service ✅

📦 Redis
   Host: localhost
   Port: 6379
   Password: redis123
```

### 3️⃣ 서비스 시작

```bash
cd /home/onyxsard/workspace/sololite/backend

# 전체 서비스 시작 (개발 모드)
pnpm start:dev

# 또는 개별 서비스
pnpm start:gateway   # 3000
pnpm start:auth      # 3001
pnpm start:admin     # 3002
pnpm start:camera    # 3003
pnpm start:partner   # 3004
pnpm start:bullmq    # 3006
```

---

## 🎯 실시간 모니터링 방법

### 방법 1: 터미널 4개 분할 (추천) ⭐

```bash
터미널 1 (왼쪽 위): 서비스 실행
$ pnpm start:dev

터미널 2 (오른쪽 위): 로그 모니터링
$ tail -f logs/combined.log

터미널 3 (왼쪽 아래): Circuit Breaker 상태
$ watch -n 2 'curl -s http://localhost:3000/circuit-breaker/status | jq'

터미널 4 (오른쪽 아래): 명령 실행
$ curl http://localhost:3000/health
```

### 방법 2: tmux 사용 (고급)

```bash
# tmux 세션 생성
tmux new -s sololite-dev

# 창 분할
Ctrl+B, %  # 좌우 분할
Ctrl+B, "  # 상하 분할

# 창 이동
Ctrl+B, 방향키

# 각 창에서
창 1: pnpm start:dev
창 2: tail -f logs/combined.log
창 3: watch -n 2 'curl -s http://localhost:3000/circuit-breaker/status'
창 4: docker stats

# 세션 종료 (모든 창 유지)
Ctrl+B, d

# 세션 재접속
tmux attach -t sololite-dev
```

---

## 📝 로그 모니터링

### 1. 전체 로그

```bash
# 모든 로그 실시간
tail -f logs/combined.log

# 컬러 출력
tail -f logs/combined.log | ccze -A

# 최근 100줄
tail -100 logs/combined.log
```

### 2. 서비스별 로그

```bash
# Gateway 로그
tail -f logs/gateway-dev.log

# Partner 로그
tail -f logs/partner-dev.log

# 에러 로그만
tail -f logs/error.log

# 특정 패턴 검색
tail -f logs/combined.log | grep "ERROR"
tail -f logs/combined.log | grep "Circuit"
```

### 3. 여러 로그 동시 보기

```bash
# 2개 로그 동시
tail -f logs/gateway-dev.log logs/partner-dev.log

# 모든 dev 로그
tail -f logs/*-dev.log
```

---

## 🔍 데이터베이스 모니터링

### PostgreSQL 접속

```bash
# 1. Docker 내부 psql 실행
docker exec -it sololite-postgres-master psql -U postgres

# 2. 명령어
\l                    # 데이터베이스 목록
\c auth_service       # auth_service 접속
\dn                   # 스키마 목록
\dt security.*        # security 스키마 테이블
\d security.api_keys  # api_keys 테이블 구조

# 3. 쿼리 실행
SELECT * FROM security.api_keys LIMIT 5;

# 4. 종료
\q
```

### 특정 DB 빠른 조회

```bash
# auth_service 스키마 확인
docker exec sololite-postgres-master psql -U postgres -d auth_service -c "\dn"

# api_keys 테이블 데이터
docker exec sololite-postgres-master psql -U postgres -d auth_service -c "SELECT key_id, name, scopes FROM security.api_keys LIMIT 5;"

# partner_service 테이블 목록
docker exec sololite-postgres-master psql -U postgres -d partner_service -c "\dt"
```

### Redis 모니터링

```bash
# Redis CLI 접속
docker exec -it sololite-redis redis-cli -a redis123

# 명령어
PING                  # 연결 확인
INFO                  # 서버 정보
DBSIZE                # 키 개수
KEYS *                # 모든 키 (개발 환경만!)
MONITOR               # 실시간 명령 모니터링

# 종료
exit
```

---

## 🎯 Circuit Breaker 모니터링

### 실시간 상태 확인

```bash
# JSON 형식
curl http://localhost:3000/circuit-breaker/status

# 보기 좋게 (jq 필요)
curl -s http://localhost:3000/circuit-breaker/status | jq

# 실시간 업데이트 (2초마다)
watch -n 2 'curl -s http://localhost:3000/circuit-breaker/status | jq'

# 특정 서비스만
curl http://localhost:3000/circuit-breaker/status/auth | jq
```

### Circuit Breaker 테스트

```bash
# 1. 서비스를 일부러 죽이기
# (또는 잘못된 포트로 요청)

# 2. 여러 번 요청 (Circuit을 OPEN으로 만들기)
for i in {1..10}; do
  curl http://localhost:3000/auth/health 2>/dev/null || echo "Failed $i"
done

# 3. Circuit 상태 확인
curl http://localhost:3000/circuit-breaker/status/auth | jq

# 4. Circuit 리셋
curl -X POST http://localhost:3000/circuit-breaker/reset/auth
```

---

## 🩺 Health Check 모니터링

### 전체 서비스 상태

```bash
# API Gateway Health
curl http://localhost:3000/health | jq

# 실시간 모니터링
watch -n 5 'curl -s http://localhost:3000/health | jq'
```

### 개별 서비스 Health

```bash
# Auth Service
curl http://localhost:3001/health

# Partner Service
curl http://localhost:3004/health

# BullMQ Service
curl http://localhost:3006/health

# 모든 서비스 한번에 체크
for port in 3000 3001 3002 3003 3004 3005 3006 3007; do
  echo "Port $port:"
  curl -s http://localhost:$port/health 2>/dev/null | jq -r '.status' || echo "Not running"
done
```

---

## 📊 시스템 리소스 모니터링

### Docker 리소스

```bash
# 실시간 리소스 사용량
docker stats sololite-postgres-master sololite-redis

# 한번만 체크
docker stats --no-stream

# CPU, 메모리 사용량만
docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

### 시스템 전체

```bash
# 프로세스 모니터링
htop

# Node 프로세스만
ps aux | grep node

# 포트 사용 확인
sudo netstat -tlnp | grep -E '3000|3001|3002|3003|3004|3005|3006|3007|5432|6379'

# 또는
sudo lsof -i -P -n | grep LISTEN | grep -E '3000|5432|6379'
```

---

## 🚀 자동 모니터링 대시보드

### 모니터링 스크립트

**파일 생성**: `scripts/dev-dashboard.sh`

```bash
#!/bin/bash

# 컬러 정의
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

clear

echo -e "${BLUE}════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   🚀 SoloLite 개발 모니터링 대시보드${NC}"
echo -e "${BLUE}════════════════════════════════════════════════${NC}"

while true; do
  # 현재 시간
  echo ""
  echo -e "${YELLOW}📅 $(date '+%Y-%m-%d %H:%M:%S')${NC}"
  echo "────────────────────────────────────────────────"
  
  # Docker 상태
  echo ""
  echo -e "${BLUE}🐳 Docker 컨테이너:${NC}"
  docker ps --filter "name=sololite" --format "  {{.Names}}: {{.Status}}" | head -5
  
  # 데이터베이스 연결
  echo ""
  echo -e "${BLUE}💾 PostgreSQL:${NC}"
  if docker exec sololite-postgres-master psql -U postgres -c "SELECT 1" > /dev/null 2>&1; then
    echo -e "  ${GREEN}✓${NC} 연결 정상"
  else
    echo -e "  ${RED}✗${NC} 연결 실패"
  fi
  
  # Redis 연결
  echo ""
  echo -e "${BLUE}📦 Redis:${NC}"
  if docker exec sololite-redis redis-cli -a redis123 PING > /dev/null 2>&1; then
    echo -e "  ${GREEN}✓${NC} 연결 정상"
    KEYS=$(docker exec sololite-redis redis-cli -a redis123 DBSIZE 2>/dev/null | grep -oE '[0-9]+')
    echo "  Keys: $KEYS"
  else
    echo -e "  ${RED}✗${NC} 연결 실패"
  fi
  
  # 서비스 Health Check
  echo ""
  echo -e "${BLUE}💚 서비스 상태:${NC}"
  for port in 3000 3001 3004 3006; do
    SERVICE_NAME=$(case $port in
      3000) echo "Gateway   " ;;
      3001) echo "Auth      " ;;
      3004) echo "Partner   " ;;
      3006) echo "BullMQ    " ;;
    esac)
    
    STATUS=$(curl -s http://localhost:$port/health 2>/dev/null)
    if [ $? -eq 0 ]; then
      echo -e "  ${GREEN}✓${NC} $SERVICE_NAME (${port})"
    else
      echo -e "  ${RED}✗${NC} $SERVICE_NAME (${port})"
    fi
  done
  
  # Circuit Breaker 상태
  echo ""
  echo -e "${BLUE}🔌 Circuit Breaker:${NC}"
  CB_STATUS=$(curl -s http://localhost:3000/circuit-breaker/status 2>/dev/null)
  if [ $? -eq 0 ]; then
    echo "$CB_STATUS" | jq -r '.services | to_entries[] | "  \(.key): \(.value.state)"' 2>/dev/null || echo "  데이터 파싱 실패"
  else
    echo "  Gateway 시작 전"
  fi
  
  # 최근 로그 (에러만)
  echo ""
  echo -e "${BLUE}🚨 최근 에러 로그 (5줄):${NC}"
  if [ -f logs/error.log ]; then
    tail -5 logs/error.log | sed 's/^/  /'
  else
    echo "  에러 없음"
  fi
  
  echo ""
  echo "────────────────────────────────────────────────"
  echo -e "${YELLOW}다음 업데이트: 5초 후...${NC}"
  
  sleep 5
  clear
done
```

**사용법**:
```bash
chmod +x scripts/dev-dashboard.sh
./scripts/dev-dashboard.sh
```

---

## 🔗 데이터베이스 연결 확인

### ✅ **Docker PostgreSQL 연결 정보**

```bash
호스트: localhost
포트: 5432
사용자: postgres
비밀번호: postgres123

# .env.local에서 확인:
DB_WRITE_HOST=localhost
DB_WRITE_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres123
```

### 생성된 데이터베이스 (8개)

```
✅ auth_service        - 인증/사용자
✅ admin_service       - 관리자
✅ camera_service      - 카메라
✅ partner_service     - 파트너
✅ bullmq_service      - 백그라운드 작업
✅ wza_service         - Wowza 모니터링
✅ file_upload_service - 파일 업로드
✅ saga_service        - 분산 트랜잭션
```

### auth_service 스키마 확인됨

```sql
security 스키마:
  ├─ api_keys ✅
  ├─ ip_access_control ✅
  ├─ login_attempts ✅
  ├─ revoked_tokens ✅
  └─ security_policies ✅
```

---

## 🛠️ 유용한 명령어 모음

### 데이터베이스 조회

```bash
# 모든 데이터베이스 목록
docker exec sololite-postgres-master psql -U postgres -c "\l"

# auth_service 스키마
docker exec sololite-postgres-master psql -U postgres -d auth_service -c "\dn"

# security 스키마 테이블
docker exec sololite-postgres-master psql -U postgres -d auth_service -c "\dt security.*"

# api_keys 테이블 조회
docker exec sololite-postgres-master psql -U postgres -d auth_service -c "SELECT key_id, name, owner_type, scopes FROM security.api_keys LIMIT 5;"

# partner 테이블 조회
docker exec sololite-postgres-master psql -U postgres -d partner_service -c "SELECT id, name, api_key FROM partners LIMIT 5;"
```

### Redis 조회

```bash
# Redis 정보
docker exec sololite-redis redis-cli -a redis123 INFO | grep -E "redis_version|used_memory_human|connected_clients"

# 키 개수
docker exec sololite-redis redis-cli -a redis123 DBSIZE

# 특정 키 조회
docker exec sololite-redis redis-cli -a redis123 GET "some-key"

# 패턴 매칭
docker exec sololite-redis redis-cli -a redis123 KEYS "user:*"
```

### 서비스 상태

```bash
# 서비스 관리 스크립트 사용
./scripts/service-manager.sh status
./scripts/service-manager.sh health
./scripts/service-manager.sh logs gateway

# 프로세스 확인
ps aux | grep "nx serve" | grep -v grep

# 포트 확인
sudo lsof -i :3000  # Gateway
sudo lsof -i :3001  # Auth
sudo lsof -i :5432  # PostgreSQL
sudo lsof -i :6379  # Redis
```

---

## 📊 Swagger API 문서

### 접속 URL

```bash
# API Gateway Swagger
http://localhost:3000/api/docs

# 개별 서비스 (만약 Swagger 활성화되어 있다면)
http://localhost:3001/api/docs  # Auth
http://localhost:3004/api/docs  # Partner
http://localhost:3006/api/docs  # BullMQ
```

### Swagger 활용

```
1. 각 엔드포인트 테스트
2. Request/Response 확인
3. Try it out으로 직접 호출
4. curl 명령어 복사
```

---

## 🧪 API 테스트

### Health Check

```bash
# Gateway
curl http://localhost:3000/health | jq

# Auth
curl http://localhost:3001/health | jq

# Partner
curl http://localhost:3004/health | jq
```

### Circuit Breaker

```bash
# 전체 상태
curl http://localhost:3000/circuit-breaker/status | jq

# 특정 서비스
curl http://localhost:3000/circuit-breaker/status/auth | jq

# 리셋
curl -X POST http://localhost:3000/circuit-breaker/reset/auth
```

### BullMQ (Proxy 통해)

```bash
# Health (Gateway 통해)
curl http://localhost:3000/bullmq/health

# 직접 접속
curl http://localhost:3006/health
```

---

## 🎨 VSCode 터미널 설정 (추천)

### 터미널 레이아웃

```
┌─────────────────────┬─────────────────────┐
│  Terminal 1         │  Terminal 2         │
│  pnpm start:dev     │  tail -f logs/*.log │
│                     │                     │
│  (서비스 실행)       │  (로그 모니터링)     │
├─────────────────────┼─────────────────────┤
│  Terminal 3         │  Terminal 4         │
│  watch curl CB      │  명령 실행용         │
│                     │                     │
│  (Circuit Breaker)  │  (자유 사용)        │
└─────────────────────┴─────────────────────┘
```

**설정 방법**:
1. VSCode 하단 터미널 열기
2. `+` 버튼으로 터미널 추가
3. 터미널 우클릭 → Split Terminal
4. 각 터미널에서 명령 실행

---

## 🚨 트러블슈팅

### PostgreSQL 연결 안 됨

```bash
# 컨테이너 상태 확인
docker ps -a | grep postgres

# 로그 확인
docker logs sololite-postgres-master

# 재시작
docker restart sololite-postgres-master

# 포트 충돌 확인
sudo lsof -i :5432
```

### Redis 연결 안 됨

```bash
# 컨테이너 상태
docker ps -a | grep redis

# 로그 확인
docker logs sololite-redis

# 재시작
docker restart sololite-redis

# 연결 테스트
docker exec sololite-redis redis-cli -a redis123 PING
```

### 서비스 시작 안 됨

```bash
# 로그 확인
cat logs/gateway-dev.log
cat logs/error.log

# 포트 충돌 확인
sudo lsof -i :3000

# 프로세스 확인
ps aux | grep "nx serve"

# 강제 종료
pkill -f "nx serve"
```

---

## 📱 모바일/원격 모니터링 (선택)

### ngrok으로 외부 접근

```bash
# ngrok 설치
# https://ngrok.com/download

# Gateway 포트 공개
ngrok http 3000

# 결과:
# Forwarding: https://xxxx.ngrok.io → http://localhost:3000

# 스마트폰에서 접속
# https://xxxx.ngrok.io/health
# https://xxxx.ngrok.io/circuit-breaker/status
```

---

## 🎯 완전한 개발 워크플로우

### 시작

```bash
# 1. Docker 환경 (이미 실행 중)
./docker-start.sh  # 필요시

# 2. 모니터링 대시보드 (백그라운드)
./scripts/dev-dashboard.sh &

# 3. 서비스 시작
pnpm start:dev

# 4. 브라우저에서 Swagger
http://localhost:3000/api/docs
```

### 개발 중

```bash
# 터미널 1: 서비스 실행
pnpm start:dev

# 터미널 2: 로그 모니터링
tail -f logs/combined.log | grep -E "ERROR|Circuit|API"

# 터미널 3: API 테스트
curl http://localhost:3000/health
curl http://localhost:3000/circuit-breaker/status
```

### 종료

```bash
# 서비스 중지
Ctrl+C (터미널 1)

# 또는
./scripts/service-manager.sh stop dev

# Docker 환경은 계속 실행 (다음 개발 때 빠르게 시작)
# 정리하려면:
./docker-stop.sh
```

---

## 💡 Pro Tips

### 1. 로그 파일 크기 관리

```bash
# 로그 파일 크기 확인
du -h logs/*.log

# 로그 삭제 (개발 중 필요시)
rm logs/*-dev.log
```

### 2. 데이터베이스 초기화

```bash
# 모든 데이터 삭제 및 재시작
./docker-stop.sh --clean
./docker-start.sh
```

### 3. 환경변수 확인

```bash
# 현재 로드된 환경변수
cat .env.local

# 서비스에서 실제 사용되는 값
docker exec sololite-postgres-master env | grep DB
```

---

## 📚 관련 문서

- **Docker 빠른 시작**: `QUICK_START_DOCKER.md`
- **서비스 관리**: `scripts/service-manager.sh`
- **Circuit Breaker**: `docs/CIRCUIT-BREAKER-IMPLEMENTATION-GUIDE.md`
- **프로덕션 배포**: `docs/PRODUCTION-DEPLOYMENT-GUIDE.md`

---

**작성일**: 2025년 10월 9일  
**최종 업데이트**: 2025년 10월 9일

