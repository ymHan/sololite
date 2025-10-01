# 🐳 Docker로 빠르게 시작하기

로컬에 PostgreSQL이 없어도 Docker로 바로 개발을 시작할 수 있습니다!

## ⚡ 3분 안에 시작하기

### 1단계: Docker 환경 시작

```bash
./docker-start.sh
```

### 2단계: 데이터베이스 확인

```bash
# PostgreSQL 접속
docker exec -it sololite-postgres-master psql -U postgres

# 데이터베이스 목록
\l

# 종료
\q
```

### 3단계: 애플리케이션 시작

```bash
# 전체 서비스 시작
pnpm start:dev

# 또는 개별 서비스
pnpm start:auth
```

### 4단계: 테스트

```bash
# 유닛 테스트
pnpm test

# 특정 서비스 테스트
pnpm test:auth
```

---

## 🎯 완료!

이제 다음 URL에서 서비스를 확인할 수 있습니다:

- **API Gateway**: http://localhost:3000
- **Auth Service**: http://localhost:3001
- **Admin Service**: http://localhost:3002
- **pgAdmin**: http://localhost:5050 (--tools 옵션 사용 시)

---

## 📊 포함된 서비스

### 필수
- ✅ PostgreSQL Master (Write) - 5432
- ✅ PostgreSQL Replica (Read) - 5433
- ✅ Redis - 6379

### 자동 생성 데이터베이스
- ✅ auth_service
- ✅ admin_service
- ✅ camera_service
- ✅ partner_service
- ✅ bullmq_service
- ✅ wza_service
- ✅ file_upload_service
- ✅ saga_service

---

## 🛠️ 유용한 명령어

```bash
# Docker 환경 시작
./docker-start.sh

# 도구 포함 시작 (pgAdmin, Redis Commander)
./docker-start.sh --tools

# 환경 중지
./docker-stop.sh

# 데이터 초기화
./docker-stop.sh --clean

# 로그 확인
docker-compose logs -f postgres-master
docker-compose logs -f redis

# PostgreSQL 접속
docker exec -it sololite-postgres-master psql -U postgres -d auth_service

# Redis CLI
docker exec -it sololite-redis redis-cli -a redis123
```

---

## 🔧 트러블슈팅

### 포트 충돌

다른 서비스가 포트를 사용 중이면:

```bash
# 사용 중인 포트 확인
sudo lsof -i :5432
sudo lsof -i :6379

# docker-compose.yml에서 포트 변경
# 예: "15432:5432"
```

### 데이터 초기화

```bash
# 모든 데이터 삭제 및 재시작
./docker-stop.sh --clean
./docker-start.sh
```

---

자세한 내용은 [docker/README.md](./docker/README.md)를 참조하세요.
