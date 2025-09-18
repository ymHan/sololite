#!/bin/bash

# 파트너 서비스 시드 데이터 실행 스크립트

echo "🌱 파트너 서비스 시드 데이터 실행..."

# 프로젝트 루트로 이동
cd "$(dirname "$0")/.."

# 환경 변수 로드
if [ -f ".env.local" ]; then
    export $(cat .env.local | grep -v '^#' | xargs)
fi

# 시드 데이터 실행
echo "📊 시스템 파트너 및 기본 데이터 생성 중..."

# 간단한 Node.js 스크립트로 시드 실행
node -e "
const { NestFactory } = require('@nestjs/core');
const { PartnerModule } = require('./dist/apps/api-partner/src/modules/partner.module');
const { PartnerSeedService } = require('./dist/apps/api-partner/src/seeds/partner.seed');

async function runSeed() {
  try {
    const app = await NestFactory.createApplicationContext(PartnerModule);
    const seedService = app.get(PartnerSeedService);
    await seedService.runSeeds();
    await app.close();
    console.log('✅ 시드 데이터 실행 완료!');
  } catch (error) {
    console.error('❌ 시드 데이터 실행 실패:', error);
    process.exit(1);
  }
}

runSeed();
"

echo "🎉 파트너 서비스 시드 데이터 완료!"
