#!/bin/bash

# SoliLite 프로덕션 서비스 시작 스크립트

echo "🚀 SoliLite 프로덕션 서비스를 시작합니다..."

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
