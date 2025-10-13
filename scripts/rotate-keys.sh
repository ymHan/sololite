#!/bin/bash
# 키 로테이션 스크립트

set -e

echo "🔄 키 로테이션 시작..."

# 1. 환경 확인
if [ -z "$ROTATE_ENV" ]; then
    echo "❌ ROTATE_ENV 환경변수를 설정해주세요 (local|staging|production)"
    exit 1
fi

echo "📋 로테이션 환경: $ROTATE_ENV"

# 2. 기존 키 백업
if [ -f ".env.key" ]; then
    BACKUP_FILE=".env.key.backup.$(date +%Y%m%d_%H%M%S)"
    cp .env.key "$BACKUP_FILE"
    echo "✅ 기존 키 백업: $BACKUP_FILE"
fi

# 3. 새 키 생성
echo "🔑 새 암호화 키 생성 중..."
openssl rand -base64 32 > .env.key.new
echo "✅ 새 키 생성 완료: .env.key.new"

# 4. 기존 환경변수 파일들 재암호화
ENV_FILES=(".env.local" ".env.staging" ".env.production")

for env_file in "${ENV_FILES[@]}"; do
    if [ -f "$env_file" ]; then
        echo "🔒 $env_file 재암호화 중..."
        openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 -in "$env_file" -out "${env_file}.enc.new" -pass file:.env.key.new
        echo "✅ 재암호화 완료: ${env_file}.enc.new"
    fi
done

# 5. 사용자 확인
echo ""
echo "⚠️  새 키로 재암호화가 완료되었습니다."
echo "📋 다음 단계를 수행하세요:"
echo "   1. 새 키(.env.key.new)를 안전하게 배포"
echo "   2. 새 암호화 파일들(.enc.new)을 배포"
echo "   3. 서버에서 키 교체 및 테스트"
echo "   4. 정상 동작 확인 후 기존 파일들 삭제"
echo ""
read -p "계속하시겠습니까? (y/N): " -n 1 -r
echo

if [[ $REPLY =~ ^[Yy]$ ]]; then
    # 6. 파일 교체
    mv .env.key.new .env.key
    for env_file in "${ENV_FILES[@]}"; do
        if [ -f "${env_file}.enc.new" ]; then
            mv "${env_file}.enc.new" "${env_file}.enc"
        fi
    done
    echo "✅ 키 로테이션 완료!"
else
    echo "❌ 키 로테이션 취소됨"
    rm -f .env.key.new *.enc.new
    exit 1
fi
