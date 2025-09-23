#!/bin/bash
# 개발용 모든 서비스 중지 (개별 터미널 방식)

echo "🛑 SoloLite API 서비스들을 중지합니다..."
echo ""
echo "🎯 개별 터미널에서 실행 중인 서비스들을 중지하세요:"
echo ""
echo "각 터미널에서 Ctrl+C를 눌러 서비스를 중지하세요"
echo ""
echo "또는 다음 명령어로 모든 nx 프로세스를 중지할 수 있습니다:"
echo "pkill -f 'nx serve api-'"
echo ""
echo "💡 PM2를 사용했다면: pnpm run stop:all"
echo ""
echo "🔧 수동으로 프로세스 중지:"
pkill -f "nx serve api-" 2>/dev/null && echo "✅ nx 프로세스 중지 완료" || echo "⚠️  실행 중인 nx 프로세스가 없습니다"

echo "✅ 개발 서비스 중지 완료!"
