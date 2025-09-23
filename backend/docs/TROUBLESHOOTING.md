# SoloLite 문제 해결 가이드

이 문서는 SoloLite 백엔드 시스템에서 발생할 수 있는 일반적인 문제들과 해결 방법을 제공합니다.

## 🚨 긴급 문제 해결

### 서비스가 시작되지 않는 경우

#### 1. 포트 충돌
```bash
# 포트 사용 현황 확인
lsof -i :3000
lsof -i :3001
lsof -i :3002

# 충돌하는 프로세스 종료
kill -9 <PID>

# 서비스 재시작
./scripts/service-manager.sh restart dev
```

#### 2. 데이터베이스 연결 실패
```bash
# PostgreSQL 서비스 상태 확인
sudo systemctl status postgresql

# PostgreSQL 재시작
sudo systemctl restart postgresql

# 연결 테스트
psql -h localhost -U postgres -d auth_service -c "SELECT 1;"
```

#### 3. 환경변수 문제
```bash
# 환경변수 파일 확인
ls -la .env*

# 환경변수 로드 테스트
node -e "require('dotenv').config({path: '.env.local'}); console.log(process.env.DB_WRITE_HOST);"

# 환경변수 복호화 (암호화된 경우)
./scripts/decrypt-env.sh
```

### 메모리 부족 문제

#### 1. Node.js 메모리 부족
```bash
# 메모리 사용량 확인
ps aux | grep node

# 메모리 제한 증가
NODE_OPTIONS="--max-old-space-size=4096" pnpm run start:auth

# 또는 환경변수로 설정
export NODE_OPTIONS="--max-old-space-size=4096"
```

#### 2. 시스템 메모리 부족
```bash
# 시스템 메모리 사용량 확인
free -h

# PostgreSQL 메모리 설정 확인
psql -h localhost -U postgres -c "SHOW shared_buffers;"
psql -h localhost -U postgres -c "SHOW work_mem;"
```

## 🔧 일반적인 문제 해결

### API 키 관련 문제

#### 1. API 키가 작동하지 않는 경우
```bash
# API 키 생성
./scripts/create-api-key.sh

# API 키 검증
curl -H "X-API-Key: your-key" http://localhost:3000/api/test

# 데이터베이스에서 API 키 확인
psql -h localhost -U postgres -d auth_service -c "SELECT * FROM api_keys WHERE key_id = 'your-key-id';"
```

#### 2. API 키 권한 문제
```bash
# API 키 스코프 확인
psql -h localhost -U postgres -d auth_service -c "SELECT key_id, scopes FROM api_keys WHERE key_id = 'your-key-id';"

# API 키 수정
psql -h localhost -U postgres -d auth_service -c "UPDATE api_keys SET scopes = 'read,write' WHERE key_id = 'your-key-id';"
```

### 인증 관련 문제

#### 1. JWT 토큰 문제
```bash
# 토큰 검증
curl -H "Authorization: Bearer your-token" http://localhost:3000/api/auth/verify

# 토큰 갱신
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken": "your-refresh-token"}'
```

#### 2. 세션 만료 문제
```bash
# 세션 상태 확인
psql -h localhost -U postgres -d auth_service -c "SELECT * FROM sessions WHERE user_id = 'user-id';"

# 만료된 세션 정리
psql -h localhost -U postgres -d auth_service -c "DELETE FROM sessions WHERE expires_at < NOW();"
```

### 데이터베이스 관련 문제

#### 1. 연결 풀 고갈
```bash
# 활성 연결 확인
psql -h localhost -U postgres -c "SELECT count(*) FROM pg_stat_activity;"

# 연결 풀 설정 확인
psql -h localhost -U postgres -c "SHOW max_connections;"

# PgBouncer 상태 확인
psql -h localhost -p 6432 -U postgres -c "SHOW POOLS;"
```

#### 2. 마이그레이션 실패
```bash
# 마이그레이션 상태 확인
npx typeorm migration:show

# 마이그레이션 롤백
npx typeorm migration:revert

# 수동 마이그레이션 실행
psql -h localhost -U postgres -d auth_service -f sql/auth_service.sql
```

#### 3. 데이터베이스 락 문제
```bash
# 활성 락 확인
psql -h localhost -U postgres -c "SELECT * FROM pg_locks WHERE NOT granted;"

# 락 해제
psql -h localhost -U postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle in transaction';"
```

### 네트워크 관련 문제

#### 1. gRPC 연결 실패
```bash
# gRPC 서비스 상태 확인
grpcurl -plaintext localhost:3001 list

# 네트워크 연결 테스트
telnet localhost 3001

# 방화벽 확인
sudo ufw status
```

#### 2. CORS 문제
```typescript
// CORS 설정 확인
const app = await NestFactory.create(AppModule);
app.enableCors({
  origin: ['http://localhost:3000', 'https://yourdomain.com'],
  credentials: true,
});
```

### 로그 및 모니터링 문제

#### 1. 로그가 생성되지 않는 경우
```bash
# 로그 디렉토리 확인
ls -la logs/

# 로그 디렉토리 생성
mkdir -p logs

# 로그 권한 확인
chmod 755 logs/
```

#### 2. 로그 파일이 너무 큰 경우
```bash
# 로그 파일 크기 확인
du -h logs/*.log

# 로그 로테이션 설정
logrotate -f /etc/logrotate.d/sololite

# 수동 로그 정리
find logs/ -name "*.log" -mtime +7 -delete
```

#### 3. 모니터링 메트릭이 수집되지 않는 경우
```bash
# 메트릭 엔드포인트 확인
curl http://localhost:3005/api/monitor/metrics

# Redis 연결 확인
redis-cli ping

# 메트릭 수집 서비스 상태 확인
./scripts/service-manager.sh status
```

## 🔍 디버깅 도구

### 로그 분석

#### 1. 실시간 로그 모니터링
```bash
# 모든 서비스 로그 모니터링
tail -f logs/*.log

# 특정 서비스 로그 모니터링
tail -f logs/auth.log

# 에러 로그만 모니터링
tail -f logs/*.log | grep ERROR
```

#### 2. 로그 검색 및 분석
```bash
# 특정 키워드 검색
grep -r "ERROR" logs/

# 시간 범위별 로그 검색
grep "2024-01-01" logs/*.log

# 로그 통계
grep -c "ERROR" logs/*.log
```

### 성능 분석

#### 1. Node.js 프로파일링
```bash
# CPU 프로파일링
node --prof dist/apps/api-auth/main.js

# 메모리 프로파일링
node --inspect dist/apps/api-auth/main.js

# 클러스터 모드로 실행
NODE_OPTIONS="--max-old-space-size=4096" node dist/apps/api-auth/main.js
```

#### 2. 데이터베이스 성능 분석
```bash
# 느린 쿼리 확인
psql -h localhost -U postgres -c "SELECT query, mean_time, calls FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"

# 인덱스 사용률 확인
psql -h localhost -U postgres -c "SELECT schemaname, tablename, indexname, idx_scan FROM pg_stat_user_indexes ORDER BY idx_scan DESC;"
```

### 네트워크 분석

#### 1. 네트워크 연결 분석
```bash
# 네트워크 연결 상태
netstat -tulpn | grep :3000

# 포트 사용 현황
ss -tulpn | grep :3000

# 네트워크 트래픽 모니터링
iftop -i eth0
```

#### 2. API 응답 시간 분석
```bash
# API 응답 시간 측정
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/api/health

# 부하 테스트
ab -n 1000 -c 10 http://localhost:3000/api/health
```

## 🛠️ 유지보수 작업

### 정기적인 정리 작업

#### 1. 로그 정리
```bash
# 7일 이상 된 로그 파일 삭제
find logs/ -name "*.log" -mtime +7 -delete

# 로그 압축
gzip logs/*.log

# 로그 로테이션 설정
cat > /etc/logrotate.d/sololite << EOF
/home/sololite/backend/logs/*.log {
    daily
    missingok
    rotate 7
    compress
    delaycompress
    notifempty
    create 644 sololite sololite
}
EOF
```

#### 2. 데이터베이스 정리
```bash
# 오래된 세션 정리
psql -h localhost -U postgres -d auth_service -c "DELETE FROM sessions WHERE expires_at < NOW() - INTERVAL '7 days';"

# 오래된 로그 정리
psql -h localhost -U postgres -d auth_service -c "DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '30 days';"

# 데이터베이스 통계 업데이트
psql -h localhost -U postgres -c "ANALYZE;"
```

#### 3. 캐시 정리
```bash
# Redis 캐시 정리
redis-cli FLUSHALL

# 특정 패턴의 키 삭제
redis-cli --scan --pattern "session:*" | xargs redis-cli DEL
```

### 백업 및 복구

#### 1. 데이터베이스 백업
```bash
# 전체 데이터베이스 백업
pg_dump -h localhost -U postgres -d auth_service > backup_auth_service_$(date +%Y%m%d).sql

# 특정 테이블 백업
pg_dump -h localhost -U postgres -d auth_service -t users > backup_users_$(date +%Y%m%d).sql

# 압축 백업
pg_dump -h localhost -U postgres -d auth_service | gzip > backup_auth_service_$(date +%Y%m%d).sql.gz
```

#### 2. 설정 파일 백업
```bash
# 환경변수 백업
cp .env.local .env.local.backup.$(date +%Y%m%d)

# 설정 파일 백업
tar -czf config_backup_$(date +%Y%m%d).tar.gz apps/*/env.example libs/config/
```

## 📞 지원 및 문의

### 문제 보고 시 포함할 정보
1. **에러 메시지**: 정확한 에러 메시지와 스택 트레이스
2. **환경 정보**: OS, Node.js 버전, 데이터베이스 버전
3. **재현 단계**: 문제를 재현할 수 있는 단계별 설명
4. **로그 파일**: 관련 로그 파일 (개인정보 제외)
5. **설정 파일**: 환경변수 및 설정 파일 (민감한 정보 제외)

### 연락처
- **문서**: [docs/](./) 디렉토리 참조
- **이슈**: GitHub Issues 사용
- **문의**: 개발팀에 직접 문의

### 유용한 명령어 모음
```bash
# 시스템 상태 확인
./scripts/service-manager.sh status

# 모든 서비스 재시작
./scripts/service-manager.sh restart dev

# 로그 모니터링
tail -f logs/*.log

# 데이터베이스 연결 테스트
psql -h localhost -U postgres -d auth_service -c "SELECT 1;"

# API 헬스 체크
curl http://localhost:3000/api/health
```

이 가이드를 참조하여 SoloLite 시스템의 문제를 효과적으로 해결할 수 있습니다.
