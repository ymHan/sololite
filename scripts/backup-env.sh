#!/bin/bash
# 환경변수 파일 백업 스크립트

set -e

BACKUP_DIR="backups/env-backups"

echo "📦 환경변수 파일 백업 시작..."

# 백업 디렉토리 생성
mkdir -p "$BACKUP_DIR"

# .env.local 백업
if [ -f ".env.local" ]; then
    BACKUP_FILE="$BACKUP_DIR/.env.local.backup"
    cp .env.local "$BACKUP_FILE"
    chmod 600 "$BACKUP_FILE"
    echo "✅ .env.local 백업 완료: $BACKUP_FILE"
else
    echo "⚠️  .env.local 파일이 없습니다"
fi

# .env.production 백업
if [ -f ".env.production" ]; then
    BACKUP_FILE="$BACKUP_DIR/.env.production.backup"
    cp .env.production "$BACKUP_FILE"
    chmod 600 "$BACKUP_FILE"
    echo "✅ .env.production 백업 완료: $BACKUP_FILE"
else
    echo "⚠️  .env.production 파일이 없습니다"
fi

# .env.key 백업 (선택사항)
if [ -f ".env.key" ]; then
    BACKUP_FILE="$BACKUP_DIR/.env.key.backup"
    cp .env.key "$BACKUP_FILE"
    chmod 600 "$BACKUP_FILE"
    echo "✅ .env.key 백업 완료: $BACKUP_FILE"
else
    echo "⚠️  .env.key 파일이 없습니다"
fi

echo ""
echo "📋 백업 완료!"
echo "📁 백업 위치: $BACKUP_DIR"
echo "🔒 모든 백업 파일은 600 권한으로 설정되었습니다"

# 백업 파일 목록 표시
echo ""
echo "📋 백업된 파일들:"
ls -la "$BACKUP_DIR"/*.backup 2>/dev/null || echo "백업 파일이 없습니다"

echo ""
echo "💡 사용법:"
echo "  백업: ./scripts/backup-env.sh"
echo "  복원: cp $BACKUP_DIR/.env.local.backup .env.local"
