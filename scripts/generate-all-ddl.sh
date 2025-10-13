#!/bin/bash

# PostgreSQL 데이터베이스 DDL 생성 스크립트
# 모든 서비스 데이터베이스의 스키마를 DDL 파일로 추출합니다

set -e

CONTAINER_NAME="sololite-postgres-master"
OUTPUT_DIR="sql"
POSTGRES_USER="postgres"

# 색상 정의
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting DDL generation for all databases...${NC}"
echo ""

# 출력 디렉토리 생성
mkdir -p "$OUTPUT_DIR"

# 데이터베이스 목록
DATABASES=(
    "auth_service"
    "admin_service"
    "camera_service"
    "partner_service"
    "bullmq_service"
    "wza_service"
    "file_upload_service"
    "saga_service"
)

# 각 데이터베이스별 DDL 생성
for db in "${DATABASES[@]}"; do
    echo -e "${YELLOW}📊 Generating DDL for ${db}...${NC}"
    
    OUTPUT_FILE="${OUTPUT_DIR}/${db}-ddl.sql"
    
    # pg_dump를 사용하여 스키마만 추출 (데이터 제외)
    docker exec "$CONTAINER_NAME" pg_dump \
        -U "$POSTGRES_USER" \
        -d "$db" \
        --schema-only \
        --no-owner \
        --no-privileges \
        --no-tablespaces \
        --no-security-labels \
        --no-comments \
        > "$OUTPUT_FILE"
    
    # 파일 크기 확인
    SIZE=$(wc -l < "$OUTPUT_FILE")
    echo -e "${GREEN}  ✅ ${OUTPUT_FILE} (${SIZE} lines)${NC}"
    echo ""
done

echo -e "${GREEN}✨ All DDL files generated successfully!${NC}"
echo ""
echo -e "${BLUE}📁 Generated files:${NC}"
ls -lh "$OUTPUT_DIR"/*.sql

echo ""
echo -e "${BLUE}📊 Summary:${NC}"
echo "  Total databases: ${#DATABASES[@]}"
echo "  Output directory: $OUTPUT_DIR/"
echo ""

