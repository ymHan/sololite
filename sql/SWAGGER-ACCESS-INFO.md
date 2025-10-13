# 🔐 Swagger/Scalar 접속 정보

**업데이트:** 2025-10-11 18:15:00

---

## 🎯 빠른 접속 정보

### Scalar API Reference (Modern) ⭐
```
🌐 URL: http://localhost:3000/api/v1/reference
👤 아이디: prod_admin_only
🔑 비밀번호: Pr0d!Secur3#P@ssw0rd$2025
```

### Swagger UI (Classic)
```
🌐 URL: http://localhost:3000/api/v1/docs
👤 아이디: prod_admin_only
🔑 비밀번호: Pr0d!Secur3#P@ssw0rd$2025
```

---

## 🔑 환경별 인증 정보

### Production (.env.production) - 현재 사용 중
```
USER: prod_admin_only
PASS: Pr0d!Secur3#P@ssw0rd$2025
```

### Local Development (.env.local)
```
USER: admin
PASS: local123
```

### Default (환경변수 없을 때)
```
USER: admin
PASS: swagger123!@#
```

---

## ⚠️ 주의사항

### 로그에서 비밀번호가 잘려 보이는 이유
로그 출력 시 쉘이 `#` 문자를 주석으로 해석하여:
```
표시됨: Pr0d!Secur3
실제값: Pr0d!Secur3#P@ssw0rd$2025
```

**실제 비밀번호는 전체 값(`Pr0d!Secur3#P@ssw0rd$2025`)입니다!**

---

## 🌟 접속 방법

### 1단계: 브라우저 열기
```bash
# Scalar (권장)
open http://localhost:3000/api/v1/reference

# Swagger
open http://localhost:3000/api/v1/docs
```

### 2단계: 인증 입력
```
Username: prod_admin_only
Password: Pr0d!Secur3#P@ssw0rd$2025
```

### 3단계: API 탐색
- Admin 섹션 클릭
- 52개 엔드포인트 확인
- Try it out으로 테스트

---

## 📋 비밀번호 변경 방법

비밀번호를 변경하려면:

### 1. .env.production 수정
```bash
vim backend/.env.production

# 아래 값 수정
SWAGGER_USER=새아이디
SWAGGER_PASSWORD=새비밀번호
```

### 2. Gateway 재시작
```bash
# Gateway 재시작
pkill -f "node.*api-gateway"
cd backend
node dist/apps/api-gateway/main.js
```

---

## 🎉 완료!

이제 아름답게 개선된 API 문서를 즐기세요! ✨

**접속 주소:**
- ✨ Scalar: http://localhost:3000/api/v1/reference
- 📚 Swagger: http://localhost:3000/api/v1/docs

**인증:**
- 👤 prod_admin_only
- 🔑 Pr0d!Secur3#P@ssw0rd$2025

---

**작성자:** Cursor AI Assistant  
**완료 시각:** 2025-10-11 18:15:00
