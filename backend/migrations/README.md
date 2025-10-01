# Database Migrations

이 디렉토리는 TypeORM 마이그레이션 파일을 저장합니다.

## 디렉토리 구조

```
migrations/
├── auth-service/          # 인증 서비스 마이그레이션
├── admin-service/         # 관리자 서비스 마이그레이션
├── camera-service/        # 카메라 서비스 마이그레이션
├── partner-service/       # 파트너 서비스 마이그레이션
├── bullmq-service/        # BullMQ 서비스 마이그레이션
├── wza-monitor-service/   # Wowza 모니터 서비스 마이그레이션
├── file-upload-service/   # 파일 업로드 서비스 마이그레이션
└── saga-service/          # Saga 서비스 마이그레이션
```

## 사용 방법

자세한 사용 방법은 [DATABASE_MIGRATION_STRATEGY.md](../docs/DATABASE_MIGRATION_STRATEGY.md)를 참조하세요.

### 빠른 시작

```bash
# 마이그레이션 생성 (엔티티 변경 감지)
pnpm migration:auth:generate AddNewColumn

# 마이그레이션 실행
pnpm migration:auth:run

# 마이그레이션 되돌리기
pnpm migration:auth:revert
```

## 주의사항

- ⚠️ 생성된 마이그레이션 파일을 수정하지 마세요 (이미 실행된 경우)
- ✅ 새로운 변경사항은 새로운 마이그레이션 파일로 생성하세요
- ✅ 모든 마이그레이션 파일을 Git에 커밋하세요
- ✅ 프로덕션 배포 전 반드시 테스트 환경에서 검증하세요

