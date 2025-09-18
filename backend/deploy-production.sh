#!/bin/bash

# SoliLite 프로덕션 배포 스크립트
# 서버: sl-v20-gateway-prd-01

set -e

echo "🚀 SoliLite 프로덕션 배포를 시작합니다..."

# 배포 정보
DEPLOY_USER="hogak"
DEPLOY_HOST="sl-v20-gateway-prd-01"
DEPLOY_PATH="/opt/sololite"
SERVICE_USER="sololite"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 로그 함수
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# 서버 연결 확인
log_info "서버 연결 확인 중..."
if ! ssh -o ConnectTimeout=10 -o BatchMode=yes ${DEPLOY_USER}@${DEPLOY_HOST} exit 2>/dev/null; then
    log_error "서버에 연결할 수 없습니다: ${DEPLOY_HOST}"
    exit 1
fi
log_success "서버 연결 확인 완료"

# 로컬 빌드
log_info "로컬 프로젝트 빌드 중..."
cd "$(dirname "$0")"

# 의존성 설치
log_info "의존성 설치 중..."
pnpm install --frozen-lockfile

# TypeScript 컴파일
log_info "TypeScript 컴파일 중..."
npx tsc --build

# 프로덕션 환경 설정
log_info "프로덕션 환경 설정 중..."
./setup-env.sh production

log_success "로컬 빌드 완료"

# 서버에 배포
log_info "서버에 배포 중..."

# 서버에 디렉토리 생성
ssh ${DEPLOY_USER}@${DEPLOY_HOST} "
    sudo mkdir -p ${DEPLOY_PATH}
    sudo chown ${DEPLOY_USER}:${DEPLOY_USER} ${DEPLOY_PATH}
"

# 프로젝트 파일 복사
log_info "프로젝트 파일 복사 중..."
rsync -avz --delete \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude 'dist' \
    --exclude '.env' \
    --exclude '*.log' \
    ./ ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PATH}/

# 서버에서 빌드 및 설정
log_info "서버에서 빌드 및 설정 중..."
ssh ${DEPLOY_USER}@${DEPLOY_HOST} "
    cd ${DEPLOY_PATH}
    
    # Node.js 버전 확인
    echo 'Node.js 버전:'
    node --version
    echo 'pnpm 버전:'
    pnpm --version
    
    # 의존성 설치
    pnpm install --frozen-lockfile --production
    
    # TypeScript 컴파일
    npx tsc --build
    
    # 환경 설정
    ./setup-env.sh production
    
    # 실행 권한 부여
    chmod +x *.sh
    
    # 서비스 사용자 생성 (없는 경우)
    if ! id ${SERVICE_USER} &>/dev/null; then
        sudo useradd -r -s /bin/false ${SERVICE_USER}
        log_success '서비스 사용자 생성: ${SERVICE_USER}'
    fi
    
    # 소유권 변경
    sudo chown -R ${SERVICE_USER}:${SERVICE_USER} ${DEPLOY_PATH}
"

log_success "배포 완료!"

# 서비스 상태 확인
log_info "서비스 상태 확인..."
ssh ${DEPLOY_USER}@${DEPLOY_HOST} "
    cd ${DEPLOY_PATH}
    
    # 포트 사용 상태 확인
    echo '포트 사용 상태:'
    netstat -tlnp | grep -E ':(3000|5005[1-7])' || echo '사용 중인 포트 없음'
    
    # 프로세스 확인
    echo '실행 중인 Node.js 프로세스:'
    ps aux | grep node | grep -v grep || echo '실행 중인 Node.js 프로세스 없음'
"

echo ""
log_success "🎉 SoliLite 프로덕션 배포가 완료되었습니다!"
echo ""
echo "📍 배포 정보:"
echo "   서버: ${DEPLOY_HOST}"
echo "   경로: ${DEPLOY_PATH}"
echo "   사용자: ${SERVICE_USER}"
echo ""
echo "🚀 다음 단계:"
echo "   1. SSH로 서버 접속: ssh ${DEPLOY_USER}@${DEPLOY_HOST}"
echo "   2. 서비스 디렉토리 이동: cd ${DEPLOY_PATH}"
echo "   3. 서비스 시작: sudo ./start-all.sh"
echo "   4. 서비스 상태 확인: sudo ./status-all.sh"
echo ""
echo "📋 주요 포트:"
echo "   API Gateway (HTTP): 3000"
echo "   Auth Service (gRPC): 50051"
echo "   Admin Service (gRPC): 50052"
echo "   Camera Service (gRPC): 50053"
echo "   Partner Service (gRPC): 50054"
echo "   BullMQ Service (gRPC/HTTP): 50055/3006"
echo "   WZA Monitor Service (gRPC): 50056"
echo "   Media Router Service (gRPC): 50057"
