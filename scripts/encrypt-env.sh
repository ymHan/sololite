#!/bin/bash
# 환경변수 암호화 스크립트

# 암호화 키 생성 (한 번만 실행)
if [ ! -f ".env.key" ]; then
    echo "🔑 암호화 키 생성 중..."
    openssl rand -base64 32 > .env.key
    echo "✅ 암호화 키가 .env.key에 저장되었습니다"
fi

# 환경변수 암호화
if [ -f ".env.local" ]; then
    echo "🔒 .env.local 암호화 중..."
    openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 -in .env.local -out .env.local.enc -pass file:.env.key
    echo "✅ 암호화된 파일: .env.local.enc"
fi

if [ -f ".env.production" ]; then
    echo "🔒 .env.production 암호화 중..."
    openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 -in .env.production -out .env.production.enc -pass file:.env.key
    echo "✅ 암호화된 파일: .env.production.enc"
fi

echo "📋 사용법:"
echo "  암호화: ./scripts/encrypt-env.sh"
echo "  복호화: ./scripts/decrypt-env.sh"
