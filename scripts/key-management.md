# .env.key 관리 가이드

## 🔑 .env.key란?
- **암호화 키**: 환경변수 파일을 암호화/복호화하는 데 사용
- **45바이트 Base64 인코딩된 키**
- **절대 Git에 커밋하면 안 됨!**

## 🛡️ 보안 관리 방법

### 1. 로컬 개발 환경
```bash
# 개발자별로 다른 키 생성
./scripts/encrypt-env.sh  # 자동으로 새 키 생성

# 키 백업 (안전한 곳에)
cp .env.key ~/secure-backup/sololite-dev.key
```

### 2. 스테이징 환경
```bash
# 스테이징 전용 키 생성
openssl rand -base64 32 > .env.staging.key

# 스테이징 환경변수 암호화
openssl enc -aes-256-cbc -salt -in .env.staging -out .env.staging.enc -pass file:.env.staging.key
```

### 3. 프로덕션 환경
```bash
# 프로덕션 전용 키 생성
openssl rand -base64 32 > .env.production.key

# 프로덕션 환경변수 암호화
openssl enc -aes-256-cbc -salt -in .env.production -out .env.production.enc -pass file:.env.production.key
```

## 🔄 키 전달 방법

### 1. 안전한 파일 전송
```bash
# SCP로 안전하게 전송
scp .env.key user@server:/secure/path/.env.key

# SFTP 사용
sftp user@server
put .env.key /secure/path/.env.key
```

### 2. 암호화된 전송
```bash
# GPG로 암호화해서 전송
gpg --symmetric --cipher-algo AES256 .env.key
# 결과: .env.key.gpg 생성

# 수신자가 복호화
gpg --decrypt .env.key.gpg > .env.key
```

### 3. 비밀 관리 서비스 사용
```bash
# AWS Secrets Manager
aws secretsmanager create-secret \
    --name "sololite/prod/encryption-key" \
    --description "Production encryption key" \
    --secret-string "$(cat .env.key)"

# HashiCorp Vault
vault kv put secret/sololite/encryption-key \
    key="$(cat .env.key)"
```

## 📋 키 관리 체크리스트

### 개발 단계
- [ ] 개발자별 고유 키 생성
- [ ] 키를 안전한 곳에 백업
- [ ] 팀원에게 키 전달 (안전한 방법으로)

### 배포 단계
- [ ] 환경별 다른 키 사용
- [ ] 키를 서버에 안전하게 배치
- [ ] 키 파일 권한 설정 (600)
- [ ] 키 백업 생성

### 운영 단계
- [ ] 정기적인 키 로테이션
- [ ] 키 접근 로그 모니터링
- [ ] 키 분실 시 복구 절차 준비

## ⚠️ 주의사항

### 절대 하지 말 것
- ❌ Git에 .env.key 커밋
- ❌ 이메일로 키 전송
- ❌ 채팅으로 키 공유
- ❌ 키를 코드에 하드코딩

### 반드시 해야 할 것
- ✅ 환경별 다른 키 사용
- ✅ 키를 안전한 방법으로 전달
- ✅ 키 파일 권한 설정
- ✅ 정기적인 키 로테이션
