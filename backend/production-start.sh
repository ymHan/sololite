#!/bin/bash

# SoliLite 프로덕션 서비스 시작 스크립트

echo "🚀 SoliLite 프로덕션 서비스를 시작합니다..."

# 프로덕션 환경 변수 설정
export NODE_ENV=production
export LOG_LEVEL=info

# 데이터베이스 설정 (프로덕션용 - 서비스별 분리 + 읽기/쓰기 분리)
# 쓰기 전용 데이터베이스 서버
export DB_WRITE_HOST=192.168.1.123
export DB_WRITE_PORT=5432
export DB_WRITE_USERNAME=postgres
export DB_WRITE_PASSWORD=Z8tQmV4zYc7xJ2rN_9dLf0aB

# 읽기 전용 데이터베이스 서버 (복제본)
export DB_READ_HOST=192.168.1.124
export DB_READ_PORT=5433
export DB_READ_USERNAME=postgres
export DB_READ_PASSWORD=Z8tQmV4zYc7xJ2rN_9dLf0aB

# 기본 데이터베이스 설정 (쓰기용으로 사용)
export DB_HOST=192.168.1.123
export DB_PORT=5432
export DB_USERNAME=postgres
export DB_PASSWORD=Z8tQmV4zYc7xJ2rN_9dLf0aB

# 각 서비스별 데이터베이스 (프로덕션)
export AUTH_DB_DATABASE=sololite_auth_prod
export ADMIN_DB_DATABASE=sololite_admin_prod
export CAMERA_DB_DATABASE=sololite_camera_prod
export PARTNER_DB_DATABASE=sololite_partner_prod
export BULLMQ_DB_DATABASE=sololite_bullmq_prod
export WZA_MONITOR_DB_DATABASE=sololite_wza_monitor_prod
export MEDIA_ROUTER_DB_DATABASE=sololite_media_router_prod

# 기본 데이터베이스 (Gateway는 별도 DB 불필요)
export DB_DATABASE=sololite_auth_prod

# Redis 설정 (프로덕션용)
export REDIS_HOST=192.168.1.125
export REDIS_PORT=6379
export REDIS_PASSWORD=your-redis-password

# JWT 설정 (프로덕션용 - 강력한 시크릿 키 사용)
export JWT_SECRET=your-super-secure-production-jwt-secret-key-here
export JWT_EXPIRES_IN=1h

# gRPC 설정
export GRPC_HOST=0.0.0.0
export GRPC_PORT=50051

# HTTP 포트 설정
export HTTP_PORT=3000

# 보안 설정
export CORS_ORIGIN=https://yourdomain.com
export RATE_LIMIT_TTL=60
export RATE_LIMIT_LIMIT=100

echo "📋 프로덕션 환경 변수 설정 완료"

# systemd 서비스 목록
SERVICES=(
    "sololite-api-gateway"
    "sololite-api-auth"
    "sololite-api-admin"
    "sololite-api-camera"
    "sololite-api-partner"
    "sololite-api-bullmq"
    "sololite-api-wza-monitor"
    "sololite-api-media-router"
)

# 로그 디렉토리 생성
sudo mkdir -p /var/log/sololite
sudo chown sololite:sololite /var/log/sololite

# systemd 서비스 파일 설치
echo "📋 systemd 서비스 파일 설치 중..."
for service in "${SERVICES[@]}"; do
    if [ -f "systemd/${service}.service" ]; then
        sudo cp "systemd/${service}.service" "/etc/systemd/system/"
        echo "  ✅ ${service}.service 설치 완료"
    else
        echo "  ⚠️  ${service}.service 파일을 찾을 수 없습니다"
    fi
done

# systemd 데몬 리로드
sudo systemctl daemon-reload

# 서비스 시작
echo "🚀 서비스 시작 중..."
for service in "${SERVICES[@]}"; do
    echo "  시작 중: ${service}"
    sudo systemctl enable "${service}"
    sudo systemctl start "${service}"
    
    # 시작 상태 확인
    sleep 2
    if sudo systemctl is-active --quiet "${service}"; then
        echo "  ✅ ${service} 시작 완료"
    else
        echo "  ❌ ${service} 시작 실패"
        sudo systemctl status "${service}" --no-pager -l
    fi
done

echo ""
echo "🎉 SoliLite 프로덕션 서비스 시작 완료!"
echo ""
echo "📍 서비스 상태 확인:"
for service in "${SERVICES[@]}"; do
    status=$(sudo systemctl is-active "${service}")
    if [ "$status" = "active" ]; then
        echo "  ✅ ${service}: ${status}"
    else
        echo "  ❌ ${service}: ${status}"
    fi
done

echo ""
echo "📋 유용한 명령어:"
echo "  서비스 상태 확인: sudo systemctl status sololite-api-*"
echo "  로그 확인: sudo journalctl -u sololite-api-* -f"
echo "  서비스 재시작: sudo systemctl restart sololite-api-*"
echo "  서비스 중지: sudo systemctl stop sololite-api-*"
