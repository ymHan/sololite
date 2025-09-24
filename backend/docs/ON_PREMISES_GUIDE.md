# SoloLite 온프레미스 환경 가이드

이 문서는 SoloLite 시스템을 온프레미스 환경에서 설정하고 운영하는 방법을 설명합니다.

## 🏢 온프레미스 환경 개요

SoloLite는 완전한 온프레미스 환경에서 작동하도록 설계되었습니다. Docker나 클라우드 서비스에 의존하지 않고, 기존의 서버 인프라를 활용합니다.

## 🖥️ 서버 요구사항

### 하드웨어 요구사항
- **CPU**: 8코어 이상 (Intel Xeon 또는 AMD EPYC 권장)
- **메모리**: 32GB 이상 (64GB 권장)
- **스토리지**: SSD 500GB 이상 (1TB 권장)
- **네트워크**: 1Gbps 이상

### 소프트웨어 요구사항
- **OS**: Ubuntu 20.04 LTS 이상 또는 CentOS 8 이상
- **Node.js**: 18.x 이상
- **pnpm**: 8.x 이상
- **PostgreSQL**: 13.x 이상
- **Redis**: 6.x 이상
- **Nginx**: 1.18 이상

## 🗄️ 데이터베이스 설정

### PostgreSQL 클러스터 구성

#### 1. PostgreSQL 설치
```bash
# Ubuntu
sudo apt update
sudo apt install postgresql-13 postgresql-client-13 postgresql-contrib-13

# CentOS/RHEL
sudo dnf install postgresql13-server postgresql13 postgresql13-contrib
sudo postgresql-13-setup initdb
sudo systemctl enable postgresql-13
sudo systemctl start postgresql-13
```

#### 2. 데이터베이스 생성
```bash
# PostgreSQL에 접속
sudo -u postgres psql

# 각 서비스별 데이터베이스 생성
CREATE DATABASE auth_service;
CREATE DATABASE admin_service;
CREATE DATABASE camera_service;
CREATE DATABASE partner_service;
CREATE DATABASE wza_service;
CREATE DATABASE bullmq_service;
CREATE DATABASE saga_service;

# 사용자 생성 및 권한 부여
CREATE USER sololite WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE auth_service TO sololite;
GRANT ALL PRIVILEGES ON DATABASE admin_service TO sololite;
GRANT ALL PRIVILEGES ON DATABASE camera_service TO sololite;
GRANT ALL PRIVILEGES ON DATABASE partner_service TO sololite;
GRANT ALL PRIVILEGES ON DATABASE wza_service TO sololite;
GRANT ALL PRIVILEGES ON DATABASE bullmq_service TO sololite;
GRANT ALL PRIVILEGES ON DATABASE saga_service TO sololite;

\q
```

#### 3. 스키마 적용
```bash
# 각 데이터베이스에 스키마 적용
psql -h localhost -U sololite -d auth_service -f sql/auth_service.sql
psql -h localhost -U sololite -d admin_service -f sql/admin_service.sql
psql -h localhost -U sololite -d camera_service -f sql/camera_service.sql
psql -h localhost -U sololite -d partner_service -f sql/partner_service.sql
psql -h localhost -U sololite -d wza_service -f sql/wza_service.sql
psql -h localhost -U sololite -d bullmq_service -f sql/bullmq_service.sql
psql -h localhost -U sololite -d saga_service -f sql/saga_service.sql
```

### Redis 설정

#### 1. Redis 설치
```bash
# Ubuntu
sudo apt install redis-server

# CentOS/RHEL
sudo dnf install redis
sudo systemctl enable redis
sudo systemctl start redis
```

#### 2. Redis 보안 설정
```bash
# Redis 설정 파일 편집
sudo nano /etc/redis/redis.conf

# 비밀번호 설정
requirepass your_redis_password

# 바인딩 주소 설정 (보안)
bind 127.0.0.1 192.168.1.0/24

# Redis 재시작
sudo systemctl restart redis
```

## 🚀 애플리케이션 배포

### 1. 소스 코드 배포
```bash
# 프로젝트 디렉토리 생성
sudo mkdir -p /opt/sololite
sudo chown $USER:$USER /opt/sololite

# 소스 코드 복사
cp -r backend /opt/sololite/
cd /opt/sololite/backend

# 의존성 설치
pnpm install

# 프로덕션 빌드
pnpm build
```

### 2. 환경변수 설정
```bash
# 환경변수 파일 생성
# 암호화된 환경변수 파일 복호화
./scripts/decrypt-env.sh

# 환경변수 편집
nano .env.production
```

#### 환경변수 예시
```bash
# Node.js 환경
NODE_ENV=production

# 데이터베이스 설정
DB_WRITE_HOST=localhost
DB_WRITE_PORT=5432
DB_WRITE_USERNAME=sololite
DB_WRITE_PASSWORD=your_secure_password
DB_WRITE_DATABASE=auth_service

# Redis 설정
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT 설정
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret_key
JWT_REFRESH_EXPIRES_IN=7d

# API 키 설정
API_KEY_SECRET=your_api_key_secret

# 서비스 포트
GATEWAY_PORT=3000
AUTH_PORT=3001
ADMIN_PORT=3002
CAMERA_PORT=3003
PARTNER_PORT=3004
WZA_MONITOR_PORT=3005
BULLMQ_PORT=3006

# CORS 설정
CORS_ORIGIN=https://yourdomain.com
```

### 3. 시스템 서비스 설정

#### systemd 서비스 파일 생성
```bash
# 서비스 파일 생성
sudo nano /etc/systemd/system/sololite.service
```

#### 서비스 파일 내용
```ini
[Unit]
Description=SoloLite Backend Services
After=network.target postgresql.service redis.service

[Service]
Type=forking
User=sololite
Group=sololite
WorkingDirectory=/opt/sololite/backend
ExecStart=/opt/sololite/backend/scripts/service-manager.sh start prod
ExecStop=/opt/sololite/backend/scripts/service-manager.sh stop prod
ExecReload=/opt/sololite/backend/scripts/service-manager.sh restart prod
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

#### 서비스 활성화
```bash
# systemd 데몬 리로드
sudo systemctl daemon-reload

# 서비스 활성화
sudo systemctl enable sololite

# 서비스 시작
sudo systemctl start sololite

# 서비스 상태 확인
sudo systemctl status sololite
```

## 🌐 웹 서버 설정

### Nginx 설정

#### 1. Nginx 설치
```bash
# Ubuntu
sudo apt install nginx

# CentOS/RHEL
sudo dnf install nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

#### 2. Nginx 설정 파일 생성
```bash
sudo nano /etc/nginx/sites-available/sololite
```

#### Nginx 설정 내용
```nginx
server {
    listen 80;
    server_name api.aisportstv.co.kr;

    # SSL 리다이렉트 (HTTPS 설정 시)
    # return 301 https://$server_name$request_uri;

    # API Gateway로 프록시
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 헬스 체크
    location /health {
        proxy_pass http://localhost:3000/api/health;
        access_log off;
    }

    # 로그 설정
    access_log /var/log/nginx/sololite_access.log;
    error_log /var/log/nginx/sololite_error.log;
}
```

#### 3. 사이트 활성화
```bash
# 사이트 활성화
sudo ln -s /etc/nginx/sites-available/sololite /etc/nginx/sites-enabled/

# 기본 사이트 비활성화
sudo rm /etc/nginx/sites-enabled/default

# Nginx 설정 테스트
sudo nginx -t

# Nginx 재시작
sudo systemctl restart nginx
```

### SSL 인증서 설정 (선택사항)

#### Let's Encrypt 사용
```bash
# Certbot 설치
sudo apt install certbot python3-certbot-nginx

# SSL 인증서 발급
sudo certbot --nginx -d api.aisportstv.co.kr

# 자동 갱신 설정
sudo crontab -e
# 다음 줄 추가
0 12 * * * /usr/bin/certbot renew --quiet
```

## 🔒 보안 설정

### 방화벽 설정
```bash
# UFW 사용 (Ubuntu)
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow from 192.168.1.0/24 to any port 5432  # PostgreSQL (내부 네트워크만)
sudo ufw allow from 192.168.1.0/24 to any port 6379  # Redis (내부 네트워크만)

# firewalld 사용 (CentOS/RHEL)
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-rich-rule="rule family='ipv4' source address='192.168.1.0/24' port protocol='tcp' port='5432' accept"
sudo firewall-cmd --permanent --add-rich-rule="rule family='ipv4' source address='192.168.1.0/24' port protocol='tcp' port='6379' accept"
sudo firewall-cmd --reload
```

### PostgreSQL 보안 설정
```bash
# PostgreSQL 설정 파일 편집
sudo nano /etc/postgresql/13/main/postgresql.conf

# 보안 설정
listen_addresses = 'localhost'
port = 5432
ssl = on
ssl_cert_file = '/etc/ssl/certs/ssl-cert-snakeoil.pem'
ssl_key_file = '/etc/ssl/private/ssl-cert-snakeoil.key'

# PostgreSQL 재시작
sudo systemctl restart postgresql
```

## 📊 모니터링 설정

### 로그 관리
```bash
# 로그 디렉토리 생성
sudo mkdir -p /var/log/sololite
sudo chown sololite:sololite /var/log/sololite

# 로그 로테이션 설정
sudo nano /etc/logrotate.d/sololite
```

#### 로그 로테이션 설정
```
/var/log/sololite/*.log {
    daily
    missingok
    rotate 7
    compress
    delaycompress
    notifempty
    create 644 sololite sololite
    postrotate
        systemctl reload sololite
    endscript
}
```

### 시스템 모니터링
```bash
# htop 설치 (시스템 모니터링)
sudo apt install htop

# iotop 설치 (I/O 모니터링)
sudo apt install iotop

# netstat 설치 (네트워크 모니터링)
sudo apt install net-tools
```

## 🔧 유지보수

### 정기적인 백업
```bash
# 백업 스크립트 생성
sudo nano /opt/sololite/backup.sh
```

#### 백업 스크립트 내용
```bash
#!/bin/bash
BACKUP_DIR="/opt/sololite/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# 백업 디렉토리 생성
mkdir -p $BACKUP_DIR

# 데이터베이스 백업
pg_dump -h localhost -U sololite -d auth_service > $BACKUP_DIR/auth_service_$DATE.sql
pg_dump -h localhost -U sololite -d admin_service > $BACKUP_DIR/admin_service_$DATE.sql
pg_dump -h localhost -U sololite -d camera_service > $BACKUP_DIR/camera_service_$DATE.sql
pg_dump -h localhost -U sololite -d partner_service > $BACKUP_DIR/partner_service_$DATE.sql
pg_dump -h localhost -U sololite -d wza_service > $BACKUP_DIR/wza_service_$DATE.sql
pg_dump -h localhost -U sololite -d bullmq_service > $BACKUP_DIR/bullmq_service_$DATE.sql
pg_dump -h localhost -U sololite -d saga_service > $BACKUP_DIR/saga_service_$DATE.sql

# 설정 파일 백업
cp -r /opt/sololite/backend/.env.production $BACKUP_DIR/env_production_$DATE

# 오래된 백업 삭제 (7일 이상)
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "env_production_*" -mtime +7 -delete

echo "Backup completed: $DATE"
```

#### 백업 스크립트 실행 권한 부여
```bash
sudo chmod +x /opt/sololite/backup.sh
```

#### 자동 백업 설정
```bash
# crontab 편집
sudo crontab -e

# 매일 새벽 2시에 백업 실행
0 2 * * * /opt/sololite/backup.sh
```

### 성능 최적화

#### PostgreSQL 튜닝
```bash
# PostgreSQL 설정 파일 편집
sudo nano /etc/postgresql/13/main/postgresql.conf

# 성능 설정
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100

# PostgreSQL 재시작
sudo systemctl restart postgresql
```

#### 시스템 최적화
```bash
# 스왑 설정
sudo nano /etc/sysctl.conf

# 다음 설정 추가
vm.swappiness = 10
vm.dirty_ratio = 15
vm.dirty_background_ratio = 5

# 설정 적용
sudo sysctl -p
```

## 🚨 문제 해결

### 서비스 상태 확인
```bash
# 모든 서비스 상태 확인
sudo systemctl status sololite postgresql redis nginx

# 로그 확인
sudo journalctl -u sololite -f
sudo tail -f /var/log/sololite/*.log
```

### 성능 모니터링
```bash
# 시스템 리소스 사용량
htop

# 디스크 I/O
sudo iotop

# 네트워크 연결
netstat -tulpn | grep :3000
```

### 데이터베이스 문제 해결
```bash
# PostgreSQL 연결 테스트
psql -h localhost -U sololite -d auth_service -c "SELECT 1;"

# 활성 연결 확인
psql -h localhost -U sololite -c "SELECT count(*) FROM pg_stat_activity;"

# 느린 쿼리 확인
psql -h localhost -U sololite -c "SELECT query, mean_time, calls FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"
```

이 가이드를 따라하면 SoloLite 시스템을 온프레미스 환경에서 안정적으로 운영할 수 있습니다.
