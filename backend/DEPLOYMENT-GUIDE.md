# 🚀 SoloLite 온프레미스 프로덕션 배포 가이드

## 📋 **배포 전 체크리스트**

### ✅ **시스템 요구사항**
- [ ] Ubuntu 20.04+ 또는 CentOS 8+
- [ ] Node.js 18+ 설치
- [ ] PostgreSQL 클러스터 구성 (HAProxy + PgBouncer + Patroni)
- [ ] Redis 서버 구성
- [ ] 최소 8GB RAM, 4 CPU 코어
- [ ] 100GB+ 디스크 공간

### ✅ **보안 설정**
- [ ] 방화벽 설정 (포트 3000-3007, 5432, 6379)
- [ ] SSL/TLS 인증서 준비
- [ ] 환경변수 암호화 설정
- [ ] API 키 관리 시스템 구성

---

## 🛠️ **1단계: 시스템 준비**

### **사용자 및 디렉토리 생성**
```bash
# sololite 사용자 생성
sudo useradd -m -s /bin/bash sololite
sudo usermod -aG sudo sololite

# 프로젝트 디렉토리 생성
sudo mkdir -p /opt/sololite
sudo chown sololite:sololite /opt/sololite
```

### **Node.js 설치**
```bash
# Node.js 18 LTS 설치
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# pnpm 설치
npm install -g pnpm
```

---

## 📦 **2단계: 애플리케이션 배포**

### **소스 코드 배포**
```bash
# 프로젝트 복사
sudo cp -r /home/onyxsard/workspace/sololite /opt/sololite/
sudo chown -R sololite:sololite /opt/sololite

# 의존성 설치
cd /opt/sololite/backend
sudo -u sololite pnpm install

# 프로덕션 빌드
sudo -u sololite pnpm build
```

### **환경변수 설정**
```bash
# 환경변수 파일 생성
sudo -u sololite cp .env.local .env.production

# 환경변수 암호화
sudo -u sololite ./scripts/encrypt-env.sh production
```

---

## 🔧 **3단계: 서비스 설정**

### **자동 시작 설정**
```bash
# crontab 설정 (부팅 시 자동 시작)
sudo -u sololite crontab -e
# 다음 라인 추가:
@reboot cd /opt/sololite/backend && ./scripts/service-manager.sh start prod
```

### **로그 로테이션 설정**
```bash
# logrotate 설정 복사
sudo cp /opt/sololite/backend/logrotate.conf /etc/logrotate.d/sololite

# logrotate 테스트
sudo logrotate -d /etc/logrotate.d/sololite
```

---

## 🌐 **4단계: 웹 서버 설정 (Nginx)**

### **Nginx 설치 및 설정**
```bash
# Nginx 설치
sudo apt-get update
sudo apt-get install nginx

# 설정 파일 생성
sudo nano /etc/nginx/sites-available/sololite
```

### **Nginx 설정 파일**
```nginx
# /etc/nginx/sites-available/sololite
upstream sololite_gateway {
    server 127.0.0.1:3000;
    server 127.0.0.1:3001 backup;
}

server {
    listen 80;
    server_name api.sololite.local;
    
    # HTTP에서 HTTPS로 리다이렉트
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.sololite.local;
    
    # SSL 인증서 설정
    ssl_certificate /etc/ssl/certs/sololite.crt;
    ssl_certificate_key /etc/ssl/private/sololite.key;
    
    # SSL 보안 설정
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;
    
    # API Gateway 프록시
    location / {
        proxy_pass http://sololite_gateway;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 타임아웃 설정
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
    }
    
    # 헬스체크 엔드포인트
    location /health {
        proxy_pass http://sololite_gateway/health;
        access_log off;
    }
}
```

### **Nginx 활성화**
```bash
# 사이트 활성화
sudo ln -s /etc/nginx/sites-available/sololite /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx
```

---

## 📊 **5단계: 모니터링 설정**

### **Prometheus 설치**
```bash
# Prometheus 다운로드 및 설치
wget https://github.com/prometheus/prometheus/releases/download/v2.45.0/prometheus-2.45.0.linux-amd64.tar.gz
tar xvfz prometheus-2.45.0.linux-amd64.tar.gz
sudo mv prometheus-2.45.0.linux-amd64 /opt/prometheus
sudo chown -R prometheus:prometheus /opt/prometheus
```

### **Prometheus 설정**
```yaml
# /opt/prometheus/prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'sololite-gateway'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    scrape_interval: 5s
    
  - job_name: 'sololite-auth'
    static_configs:
      - targets: ['localhost:3001']
    metrics_path: '/metrics'
    scrape_interval: 5s
```

---

## 🚀 **6단계: 서비스 시작 및 확인**

### **서비스 시작**
```bash
# 프로덕션 모드로 모든 서비스 시작
cd /opt/sololite/backend
sudo -u sololite ./scripts/service-manager.sh start prod

# 서비스 상태 확인
sudo -u sololite ./scripts/service-manager.sh status

# 헬스체크 실행
sudo -u sololite ./scripts/service-manager.sh health
```

### **서비스 관리 명령어**
```bash
# 서비스 시작/중지/재시작
sudo -u sololite ./scripts/service-manager.sh start prod
sudo -u sololite ./scripts/service-manager.sh stop prod
sudo -u sololite ./scripts/service-manager.sh restart prod

# 로그 확인
sudo -u sololite ./scripts/service-manager.sh logs gateway
sudo -u sololite ./scripts/service-manager.sh logs auth

# 헬스체크
sudo -u sololite ./scripts/service-manager.sh health
```

---

## 🔍 **7단계: 배포 검증**

### **기능 테스트**
```bash
# API Gateway 헬스체크
curl -k https://api.sololite.local/health

# Swagger UI 접근
# https://api.sololite.local/api/docs

# 서비스별 헬스체크
curl http://localhost:3000/health  # Gateway
curl http://localhost:3001/health  # Auth
curl http://localhost:3002/health  # Admin
```

### **성능 테스트**
```bash
# 부하 테스트 (Apache Bench)
ab -n 1000 -c 10 https://api.sololite.local/health

# 메모리 사용량 확인
ps aux | grep node
free -h
```

---

## 🛡️ **8단계: 보안 강화**

### **방화벽 설정**
```bash
# UFW 방화벽 설정
sudo ufw enable
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw allow from 192.168.1.0/24 to any port 3000:3007  # 내부 네트워크
```

### **SSL 인증서 설정**
```bash
# Let's Encrypt 인증서 (선택사항)
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d api.sololite.local
```

---

## 📋 **운영 체크리스트**

### **일일 점검**
- [ ] 서비스 상태 확인: `./scripts/service-manager.sh status`
- [ ] 헬스체크 실행: `./scripts/service-manager.sh health`
- [ ] 로그 파일 크기 확인: `du -sh logs/`
- [ ] 디스크 사용량 확인: `df -h`

### **주간 점검**
- [ ] 로그 로테이션 확인: `sudo logrotate -d /etc/logrotate.d/sololite`
- [ ] 시스템 업데이트: `sudo apt update && sudo apt upgrade`
- [ ] 백업 확인: 데이터베이스 및 설정 파일 백업

### **월간 점검**
- [ ] 보안 업데이트 적용
- [ ] 성능 모니터링 검토
- [ ] 용량 계획 검토

---

## 🆘 **문제 해결**

### **서비스가 시작되지 않는 경우**
```bash
# 로그 확인
./scripts/service-manager.sh logs [서비스명]

# 포트 충돌 확인
netstat -tlnp | grep :3000

# 프로세스 정리
./scripts/service-manager.sh stop prod
pkill -f "node.*dist/apps"
```

### **헬스체크 실패 시**
```bash
# 개별 서비스 테스트
curl http://localhost:3000/health
curl http://localhost:3001/health

# 데이터베이스 연결 확인
psql -h localhost -U postgres -c "SELECT 1;"

# Redis 연결 확인
redis-cli ping
```

---

## 📞 **지원 및 문의**

- **문서**: `/opt/sololite/backend/README.md`
- **로그**: `/opt/sololite/backend/logs/`
- **설정**: `/opt/sololite/backend/scripts/`

**배포 완료 후 반드시 모든 기능을 테스트하고 모니터링을 설정하세요!**
