#!/usr/bin/env node

const { execSync } = require('child_process');
const readline = require('readline');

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
  { name: 'all', description: '🔥 모든 서비스' },
];

console.log('\n▶️  마이그레이션 실행 스크립트\n');
console.log('사용 가능한 서비스:');
services.forEach((s, i) => {
  console.log(`  ${i + 1}. ${s.name.padEnd(15)} - ${s.description}`);
});
console.log('');

function askService() {
  return new Promise((resolve) => {
    rl.question('서비스 번호 또는 이름을 입력하세요 (예: 1 또는 auth): ', (input) => {
      const trimmed = input.trim();
      
      const num = parseInt(trimmed);
      if (!isNaN(num) && num >= 1 && num <= services.length) {
        resolve(services[num - 1].name);
        return;
      }
      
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

function runMigration(service) {
  const cmd = `pnpm migration:${service}:run`;
  
  console.log(`\n🔄 [${service}] 마이그레이션 실행 중...\n`);
  console.log('─'.repeat(60));
  
  try {
    execSync(cmd, { 
      stdio: 'inherit',
      cwd: process.cwd(),
    });
    console.log('─'.repeat(60));
    console.log(`✅ [${service}] 마이그레이션 완료!\n`);
    return true;
  } catch (error) {
    console.log('─'.repeat(60));
    console.error(`❌ [${service}] 마이그레이션 실패\n`);
    return false;
  }
}

async function main() {
  try {
    const service = await askService();
    
    if (service === 'all') {
      console.log('\n⚠️  모든 서비스의 마이그레이션을 실행합니다!');
      rl.question('계속하시겠습니까? (y/n): ', (answer) => {
        if (answer.toLowerCase() !== 'y') {
          console.log('❌ 취소되었습니다.');
          rl.close();
          process.exit(0);
        }
        
        const serviceList = services.filter(s => s.name !== 'all');
        let successCount = 0;
        let failCount = 0;
        
        console.log('\n🚀 전체 마이그레이션 시작...\n');
        
        for (const svc of serviceList) {
          const success = runMigration(svc.name);
          if (success) {
            successCount++;
          } else {
            failCount++;
          }
        }
        
        console.log('═'.repeat(60));
        console.log('📊 마이그레이션 실행 결과:');
        console.log(`   ✅ 성공: ${successCount}개`);
        console.log(`   ❌ 실패: ${failCount}개`);
        console.log(`   📁 총: ${serviceList.length}개`);
        console.log('═'.repeat(60));
        
        rl.close();
        process.exit(failCount > 0 ? 1 : 0);
      });
    } else {
      console.log(`\n📦 마이그레이션 실행 정보:`);
      console.log(`   서비스: ${service}-service`);
      console.log('');
      
      rl.question('실행하시겠습니까? (y/n): ', (answer) => {
        if (answer.toLowerCase() !== 'y') {
          console.log('❌ 취소되었습니다.');
          rl.close();
          process.exit(0);
        }
        
        const success = runMigration(service);
        
        if (success) {
          console.log(`\n다음 단계:`);
          console.log(`  1. 마이그레이션 상태 확인: pnpm migration:${service}:show`);
          console.log(`  2. 애플리케이션 테스트`);
          console.log(`  3. Git 커밋 (필요 시)`);
        } else {
          console.log(`\n💡 힌트:`);
          console.log(`  - 데이터베이스 연결을 확인하세요`);
          console.log(`  - 롤백: pnpm migration:${service}:revert`);
        }
        
        rl.close();
        process.exit(success ? 0 : 1);
      });
    }
  } catch (error) {
    console.error('오류 발생:', error);
    rl.close();
    process.exit(1);
  }
}

main();

