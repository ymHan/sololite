#!/bin/bash
# 개발용 모든 서비스 중지

echo "🛑 SoloLite API 서비스들을 중지합니다..."

# nx 프로세스 중지
echo "🧹 nx 프로세스 중지 중..."
pkill -f "nx serve api-" 2>/dev/null && echo "✅ nx 프로세스 중지 완료" || echo "⚠️  실행 중인 nx 프로세스가 없습니다"

# 추가 정리
echo "🧹 남은 프로세스 정리 중..."
pkill -f "node.*dist/apps" 2>/dev/null || true

echo "✅ 모든 개발 서비스가 중지되었습니다!"
echo "💡 필요시 'pnpm run start:dev-all'로 다시 시작할 수 있습니다."
