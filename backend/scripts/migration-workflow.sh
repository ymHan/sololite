#!/bin/bash

# 실제 마이그레이션 워크플로우 가이드 스크립트

echo "📚 마이그레이션 워크플로우 가이드"
echo "=================================="
echo ""
echo "어떤 작업을 하시겠습니까?"
echo ""
echo "1. 새 컬럼 추가"
echo "2. 새 테이블 생성"
echo "3. 컬럼 수정/삭제"
echo "4. 인덱스 추가"
echo "5. 데이터 마이그레이션"
echo "6. 전체 워크플로우 보기"
echo ""
read -p "선택 (1-6): " choice

case $choice in
    1)
        cat << 'GUIDE'

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📝 새 컬럼 추가 워크플로우
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1️⃣ 엔티티 파일 수정
   vim libs/entities/auth-service/user.entity.ts
   # @Column() 추가

2️⃣ 마이그레이션 생성
   pnpm migration:generate
   # 서비스: auth
   # 이름: AddColumnName

3️⃣ 생성된 파일 확인
   cat migrations/auth-service/*-AddColumnName.ts

4️⃣ 마이그레이션 실행
   pnpm migration:auth:run

5️⃣ 확인
   docker exec -it sololite-postgres-master \
     psql -U postgres -d auth_service -c "\d auth.users"

6️⃣ 테스트
   pnpm test:auth

7️⃣ Git 커밋
   git add libs/entities/ migrations/
   git commit -m "feat: Add column to User"

GUIDE
        ;;
    2)
        cat << 'GUIDE'

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📝 새 테이블 생성 워크플로우
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1️⃣ 엔티티 파일 생성
   touch libs/entities/auth-service/new-table.entity.ts
   # 엔티티 클래스 작성

2️⃣ index.ts에 추가
   # export * from './new-table.entity';

3️⃣ Database Module에 추가
   vim libs/database/auth-database.module.ts
   # entities 배열에 추가

4️⃣ 마이그레이션 생성
   pnpm migration:generate
   # → auth → CreateNewTable

5️⃣ 마이그레이션 실행
   pnpm migration:auth:run

6️⃣ 테이블 확인
   docker exec -it sololite-postgres-master \
     psql -U postgres -d auth_service -c "\dt auth.*"

GUIDE
        ;;
    3)
        cat << 'GUIDE'

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️  컬럼 수정/삭제 워크플로우
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  주의: 데이터 손실 가능성!

1️⃣ 데이터 백업
   pg_dump -U postgres auth_service > backup.sql

2️⃣ 중복/문제 데이터 확인
   # 예: UNIQUE 추가 시
   psql -d auth_service -c "
     SELECT email, COUNT(*) 
     FROM auth.users 
     GROUP BY email 
     HAVING COUNT(*) > 1;
   "

3️⃣ 엔티티 수정
   vim libs/entities/auth-service/user.entity.ts

4️⃣ 마이그레이션 생성
   pnpm migration:generate
   # → auth → ModifyColumnName

5️⃣ 마이그레이션 파일 검토 (중요!)
   cat migrations/auth-service/*-ModifyColumnName.ts
   # DROP, ALTER 문 확인

6️⃣ 테스트 환경에서 먼저 실행
   pnpm migration:auth:run

7️⃣ 롤백 테스트
   pnpm migration:auth:revert
   pnpm migration:auth:run

GUIDE
        ;;
    6)
        cat << 'GUIDE'

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔄 전체 워크플로우
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

개발 사이클:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
git checkout -b feature/my-change
  ↓
엔티티 수정 (vim libs/entities/...)
  ↓
pnpm migration:generate
  ↓
생성된 파일 검토 (cat migrations/...)
  ↓
pnpm migration:run
  ↓
pnpm test
  ↓
git add . && git commit -m "feat: ..."
  ↓
git push && PR 생성

프로덕션 배포:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
스테이징 검증
  ↓
pg_dump (백업)
  ↓
pnpm migration:show (확인)
  ↓
NODE_ENV=production pnpm migration:run:all
  ↓
애플리케이션 시작
  ↓
모니터링 & 검증

문제 발생 시:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
pnpm migration:revert (롤백)
  ↓
또는 백업 복원
  ↓
원인 분석 & 수정
  ↓
재배포

GUIDE
        ;;
    *)
        echo "잘못된 선택입니다."
        ;;
esac

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📚 자세한 내용은 다음 문서를 참조하세요:"
echo "   docs/MIGRATION_WORKFLOW.md"
echo "   docs/DATABASE_MIGRATION_STRATEGY.md"
echo ""
