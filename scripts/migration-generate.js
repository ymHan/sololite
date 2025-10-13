#!/usr/bin/env node

const { execSync } = require('child_process');
const readline = require('readline');
const path = require('path');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const services = [
  { name: 'auth', description: '인증 서비스' },
  { name: 'admin', description: '관리자 서비스' },
  { name: 'camera', description: '카메라 서비스' },
  { name: 'partner', description: '파트너 서비스' },
  { name: 'bullmq', description: 'BullMQ 서비스' },
  { name: 'wza-monitor', description: 'Wowza 모니터 서비스' },
  { name: 'file-upload', description: '파일 업로드 서비스' },
  { name: 'saga', description: 'Saga 서비스' },
];

console.log('\n📋 마이그레이션 생성 스크립트\n');
console.log('사용 가능한 서비스:');
services.forEach((s, i) => {
  console.log(`  ${i + 1}. ${s.name.padEnd(15)} - ${s.description}`);
});
console.log('');

function askService() {
  return new Promise((resolve) => {
    rl.question('서비스 번호 또는 이름을 입력하세요 (예: 1 또는 auth): ', (input) => {
      const trimmed = input.trim();
      
      // 숫자로 입력한 경우
      const num = parseInt(trimmed);
      if (!isNaN(num) && num >= 1 && num <= services.length) {
        resolve(services[num - 1].name);
        return;
      }
      
      // 이름으로 입력한 경우
      const service = services.find(s => s.name === trimmed);
      if (service) {
        resolve(service.name);
        return;
      }
      
      console.error(`❌ 잘못된 입력: ${trimmed}`);
      console.log('다시 입력해주세요.\n');
      resolve(askService());
    });
  });
}

function askMigrationName() {
  return new Promise((resolve) => {
    rl.question('마이그레이션 이름을 입력하세요 (PascalCase, 예: AddUserRoles): ', (name) => {
      const trimmed = name.trim();
      
      if (!trimmed) {
        console.error('❌ 마이그레이션 이름은 필수입니다.');
        console.log('다시 입력해주세요.\n');
        resolve(askMigrationName());
        return;
      }
      
      // PascalCase 검증
      if (!/^[A-Z][a-zA-Z0-9]*$/.test(trimmed)) {
        console.warn('⚠️  권장: PascalCase 형식으로 입력하세요 (예: AddUserRoles, CreateIndexes)');
        rl.question('계속하시겠습니까? (y/n): ', (answer) => {
          if (answer.toLowerCase() === 'y') {
            resolve(trimmed);
          } else {
            console.log('다시 입력해주세요.\n');
            resolve(askMigrationName());
          }
        });
        return;
      }
      
      resolve(trimmed);
    });
  });
}

async function main() {
  try {
    const service = await askService();
    const name = await askMigrationName();
    
    const configPath = `libs/database/migration-config/${service}.config.ts`;
    const migrationPath = `migrations/${service}-service/${name}`;
    
    console.log('\n📦 마이그레이션 생성 정보:');
    console.log(`   서비스: ${service}-service`);
    console.log(`   이름: ${name}`);
    console.log(`   설정 파일: ${configPath}`);
    console.log(`   저장 경로: ${migrationPath}`);
    console.log('');
    
    rl.question('생성하시겠습니까? (y/n): ', (answer) => {
      if (answer.toLowerCase() !== 'y') {
        console.log('❌ 취소되었습니다.');
        rl.close();
        process.exit(0);
      }
      
      const cmd = `typeorm-ts-node-commonjs migration:generate -d ${configPath} ${migrationPath}`;
      
      console.log(`\n🔄 실행 중: ${cmd}\n`);
      console.log('─'.repeat(60));
      
      try {
        execSync(cmd, { 
          stdio: 'inherit',
          cwd: process.cwd(),
        });
        
        console.log('─'.repeat(60));
        console.log(`\n✅ 마이그레이션 생성 완료!`);
        console.log(`📁 위치: migrations/${service}-service/`);
        console.log(`\n다음 단계:`);
        console.log(`  1. 생성된 파일을 확인하세요`);
        console.log(`  2. down() 메서드가 올바르게 작성되었는지 확인하세요`);
        console.log(`  3. 마이그레이션 실행: pnpm migration:${service}:run`);
        console.log(`  4. Git 커밋: git add migrations/ && git commit -m "feat: Add ${name} migration"`);
      } catch (error) {
        console.error('\n❌ 마이그레이션 생성 실패');
        console.error('에러 메시지:', error.message);
        console.log('\n💡 힌트:');
        console.log('  - 데이터베이스 연결을 확인하세요 (.env.local)');
        console.log('  - 엔티티 변경사항이 있는지 확인하세요');
        console.log('  - 이미 모든 변경사항이 마이그레이션되었을 수 있습니다');
        process.exit(1);
      }
      
      rl.close();
    });
  } catch (error) {
    console.error('오류 발생:', error);
    rl.close();
    process.exit(1);
  }
}

main();

