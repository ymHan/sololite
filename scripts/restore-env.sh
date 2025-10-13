#!/bin/bash
# 환경변수 파일 복원 스크립트

set -e

BACKUP_DIR="backups/env-backups"

echo "🔄 환경변수 파일 복원 도구"
echo ""

# 백업 파일 목록 표시
echo "📋 사용 가능한 백업 파일들:"
echo ""

# .env.local 백업 파일들
echo "🔹 .env.local 백업 파일들:"
ls -la "$BACKUP_DIR"/.env.local.backup.* 2>/dev/null | while read line; do
    filename=$(echo "$line" | awk '{print $NF}')
    timestamp=$(echo "$filename" | sed 's/.*backup\.//')
    echo "  $timestamp"
done

echo ""

# .env.production 백업 파일들
echo "🔹 .env.production 백업 파일들:"
ls -la "$BACKUP_DIR"/.env.production.backup.* 2>/dev/null | while read line; do
    filename=$(echo "$line" | awk '{print $NF}')
    timestamp=$(echo "$filename" | sed 's/.*backup\.//')
    echo "  $timestamp"
done

echo ""

# .env.key 백업 파일들
echo "🔹 .env.key 백업 파일들:"
ls -la "$BACKUP_DIR"/.env.key.backup.* 2>/dev/null | while read line; do
    filename=$(echo "$line" | awk '{print $NF}')
    timestamp=$(echo "$filename" | sed 's/.*backup\.//')
    echo "  $timestamp"
done

echo ""

# 복원할 파일 선택
echo "💡 사용법:"
echo "  특정 백업으로 복원:"
echo "    cp $BACKUP_DIR/.env.local.backup.YYYYMMDD_HHMMSS .env.local"
echo "    cp $BACKUP_DIR/.env.production.backup.YYYYMMDD_HHMMSS .env.production"
echo "    cp $BACKUP_DIR/.env.key.backup.YYYYMMDD_HHMMSS .env.key"
echo ""
echo "  또는 이 스크립트를 실행하여 수동으로 복원하세요"
echo ""

# 대화형 복원 (선택사항)
read -p "대화형 복원을 시작하시겠습니까? (y/N): " -n 1 -r
echo

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "🔄 대화형 복원 모드"
    
    # .env.local 복원
    read -p ".env.local을 복원하시겠습니까? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "사용 가능한 .env.local 백업:"
        ls "$BACKUP_DIR"/.env.local.backup.* 2>/dev/null | sed 's/.*backup\./  /'
        read -p "복원할 백업의 타임스탬프를 입력하세요: " timestamp
        if [ -f "$BACKUP_DIR/.env.local.backup.$timestamp" ]; then
            cp "$BACKUP_DIR/.env.local.backup.$timestamp" .env.local
            chmod 600 .env.local
            echo "✅ .env.local 복원 완료"
        else
            echo "❌ 해당 백업 파일을 찾을 수 없습니다"
        fi
    fi
    
    # .env.production 복원
    read -p ".env.production을 복원하시겠습니까? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "사용 가능한 .env.production 백업:"
        ls "$BACKUP_DIR"/.env.production.backup.* 2>/dev/null | sed 's/.*backup\./  /'
        read -p "복원할 백업의 타임스탬프를 입력하세요: " timestamp
        if [ -f "$BACKUP_DIR/.env.production.backup.$timestamp" ]; then
            cp "$BACKUP_DIR/.env.production.backup.$timestamp" .env.production
            chmod 600 .env.production
            echo "✅ .env.production 복원 완료"
        else
            echo "❌ 해당 백업 파일을 찾을 수 없습니다"
        fi
    fi
    
    # .env.key 복원
    read -p ".env.key를 복원하시겠습니까? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "사용 가능한 .env.key 백업:"
        ls "$BACKUP_DIR"/.env.key.backup.* 2>/dev/null | sed 's/.*backup\./  /'
        read -p "복원할 백업의 타임스탬프를 입력하세요: " timestamp
        if [ -f "$BACKUP_DIR/.env.key.backup.$timestamp" ]; then
            cp "$BACKUP_DIR/.env.key.backup.$timestamp" .env.key
            chmod 600 .env.key
            echo "✅ .env.key 복원 완료"
        else
            echo "❌ 해당 백업 파일을 찾을 수 없습니다"
        fi
    fi
    
    echo ""
    echo "🔄 복원 완료!"
else
    echo "📋 수동 복원을 위해 위의 사용법을 참고하세요"
fi
