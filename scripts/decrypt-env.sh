#!/bin/bash
# 환경변수 복호화 스크립트

if [ ! -f ".env.key" ]; then
    echo "❌ 암호화 키(.env.key)를 찾을 수 없습니다"
    exit 1
fi

# 환경변수 복호화
if [ -f ".env.local.enc" ]; then
    echo "🔓 .env.local 복호화 중..."
    openssl enc -aes-256-cbc -d -pbkdf2 -iter 100000 -in .env.local.enc -out .env.local -pass file:.env.key
    echo "✅ 복호화된 파일: .env.local"
fi

if [ -f ".env.production.enc" ]; then
    echo "🔓 .env.production 복호화 중..."
    openssl enc -aes-256-cbc -d -pbkdf2 -iter 100000 -in .env.production.enc -out .env.production -pass file:.env.key
    echo "✅ 복호화된 파일: .env.production"
fi

echo "📋 주의: 복호화된 파일들은 Git에 커밋되지 않습니다"
