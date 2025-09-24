# 암호화된 환경변수 배포 가이드

## 🔐 전체 워크플로우

### 1. 개발 단계 (로컬)
```bash
# 1. 환경변수 파일 작성
# 암호화된 환경변수 파일 복호화
./scripts/decrypt-env.sh
# .env.local 파일에 민감한 정보 입력

# 2. 암호화
./scripts/encrypt-env.sh
# 결과: .env.local.enc, .env.key 생성
```

### 2. 배포 준비
```bash
# 1. 암호화된 파일들을 Git에 커밋
git add .env.local.enc .env.production.enc
git commit -m "Add encrypted environment files"

# 2. 암호화 키는 별도로 안전하게 전달
# .env.key 파일을 서버 관리자에게 안전하게 전달
```

### 3. 서버 배포
```bash
# 1. 코드 배포
git pull origin main

# 2. 암호화 키 배치
# .env.key 파일을 서버의 프로젝트 루트에 배치

# 3. 환경변수 복호화 및 애플리케이션 시작
DEPLOY_ENV=production ./scripts/deploy-with-secrets.sh
```

## 🛡️ 보안 고려사항

### 1. 암호화 키 관리
- **절대 Git에 커밋하지 말 것**
- **서버별로 다른 키 사용 권장**
- **정기적인 키 로테이션**

### 2. 파일 권한
```bash
# 환경파일 권한 설정
chmod 600 .env.*
chmod 600 .env.key

# 스크립트 실행 권한
chmod +x scripts/*.sh
```

### 3. 배포 후 정리
```bash
# 복호화된 파일 삭제 (선택사항)
rm .env.local .env.production

# 암호화 키 백업
cp .env.key /secure/backup/location/
```

## 🔄 CI/CD 통합

### GitHub Actions 예시
```yaml
name: Deploy with Secrets
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Decrypt environment files
        run: |
          echo "${{ secrets.ENV_KEY }}" > .env.key
          ./scripts/decrypt-env.sh
          
      - name: Deploy application
        run: |
          DEPLOY_ENV=production ./scripts/deploy-with-secrets.sh
```

## 📋 체크리스트

- [ ] 환경변수 파일 작성 완료
- [ ] 암호화 실행 완료
- [ ] 암호화된 파일 Git 커밋
- [ ] 암호화 키 안전하게 전달
- [ ] 서버에 키 배치
- [ ] 배포 스크립트 실행
- [ ] 애플리케이션 정상 동작 확인
- [ ] 복호화된 파일 정리 (선택사항)
