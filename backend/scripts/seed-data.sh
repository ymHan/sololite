#!/bin/bash

# 색상 정의
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 스크립트 디렉토리
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo -e "${BLUE}🌱 SoloLite Seed Data Manager${NC}"
echo "================================"
echo ""

# 사용법
usage() {
    echo "Usage: $0 [service]"
    echo ""
    echo "Services:"
    echo "  admin       - Admin Service 시드 데이터"
    echo "  auth        - Auth Service 시드 데이터"
    echo "  partner     - Partner Service 시드 데이터"
    echo "  all         - 모든 서비스 시드 데이터"
    echo ""
    echo "Examples:"
    echo "  $0 admin"
    echo "  $0 all"
    exit 1
}

# .env 파일 로드
load_env() {
    if [ -f "$PROJECT_ROOT/.env.local" ]; then
        echo -e "${GREEN}✅ Loading .env.local${NC}"
        export $(cat "$PROJECT_ROOT/.env.local" | grep -v '^#' | xargs)
    elif [ -f "$PROJECT_ROOT/.env" ]; then
        echo -e "${GREEN}✅ Loading .env${NC}"
        export $(cat "$PROJECT_ROOT/.env" | grep -v '^#' | xargs)
    else
        echo -e "${YELLOW}⚠️  No .env file found, using defaults${NC}"
    fi
}

# Admin 서비스 시드
seed_admin() {
    echo -e "${BLUE}🔧 Running Admin Service seed data...${NC}"
    cd "$PROJECT_ROOT"
    
    npx ts-node --project tsconfig.json \
        apps/api-admin/src/database/seeds/seed-runner.ts
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Admin seed completed${NC}"
        return 0
    else
        echo -e "${RED}❌ Admin seed failed${NC}"
        return 1
    fi
}

# Auth 서비스 시드 (준비 중)
seed_auth() {
    echo -e "${YELLOW}⚠️  Auth seed not yet implemented${NC}"
}

# Partner 서비스 시드 (준비 중)
seed_partner() {
    echo -e "${YELLOW}⚠️  Partner seed not yet implemented${NC}"
}

# 모든 서비스 시드
seed_all() {
    echo -e "${BLUE}🌱 Seeding all services...${NC}"
    echo ""
    
    seed_admin
    ADMIN_STATUS=$?
    
    seed_auth
    AUTH_STATUS=$?
    
    seed_partner
    PARTNER_STATUS=$?
    
    echo ""
    echo "================================"
    echo -e "${BLUE}📊 Seed Summary:${NC}"
    [ $ADMIN_STATUS -eq 0 ] && echo -e "  Admin: ${GREEN}✅${NC}" || echo -e "  Admin: ${RED}❌${NC}"
    [ $AUTH_STATUS -eq 0 ] && echo -e "  Auth: ${GREEN}✅${NC}" || echo -e "  Auth: ${YELLOW}⚠️${NC}"
    [ $PARTNER_STATUS -eq 0 ] && echo -e "  Partner: ${GREEN}✅${NC}" || echo -e "  Partner: ${YELLOW}⚠️${NC}"
    echo "================================"
}

# 메인 로직
main() {
    if [ $# -eq 0 ]; then
        usage
    fi

    load_env

    case "$1" in
        admin)
            seed_admin
            ;;
        auth)
            seed_auth
            ;;
        partner)
            seed_partner
            ;;
        all)
            seed_all
            ;;
        *)
            echo -e "${RED}❌ Unknown service: $1${NC}"
            usage
            ;;
    esac
}

main "$@"

