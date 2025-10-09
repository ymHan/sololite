#!/bin/bash

# 데이터베이스 스키마 문서 생성 스크립트

set -e

CONTAINER_NAME="sololite-postgres-master"
OUTPUT_DIR="sql/schema-docs"
POSTGRES_USER="postgres"

echo "📚 Generating schema documentation..."
echo ""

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

# 각 데이터베이스별 스키마 문서 생성
for db in "${DATABASES[@]}"; do
    echo "📊 Processing $db..."
    
    OUTPUT_FILE="${OUTPUT_DIR}/${db}-schema.md"
    
    {
        echo "# ${db} 데이터베이스 스키마"
        echo ""
        echo "## 📊 테이블 목록"
        echo ""
        
        # 스키마별 테이블 목록
        docker exec "$CONTAINER_NAME" psql -U "$POSTGRES_USER" -d "$db" -t -c "
            SELECT DISTINCT table_schema 
            FROM information_schema.tables 
            WHERE table_type = 'BASE TABLE' 
              AND table_schema NOT IN ('pg_catalog', 'information_schema', 'public')
            ORDER BY table_schema;
        " | while read -r schema; do
            schema=$(echo "$schema" | xargs)
            if [ -n "$schema" ]; then
                echo "### 스키마: \`$schema\`"
                echo ""
                
                docker exec "$CONTAINER_NAME" psql -U "$POSTGRES_USER" -d "$db" -t -c "
                    SELECT '| ' || table_name || ' | ' || 
                           (SELECT count(*) FROM information_schema.columns 
                            WHERE table_schema = '$schema' 
                              AND table_name = t.table_name) || ' |'
                    FROM information_schema.tables t
                    WHERE table_schema = '$schema' 
                      AND table_type = 'BASE TABLE'
                    ORDER BY table_name;
                " | sed 's/^  *//' | sed '/^$/d' | {
                    echo "| 테이블명 | 컬럼 수 |"
                    echo "|----------|---------|"
                    cat
                }
                echo ""
            fi
        done
        
        echo "## 📋 테이블 상세"
        echo ""
        
        # 각 테이블의 상세 정보
        docker exec "$CONTAINER_NAME" psql -U "$POSTGRES_USER" -d "$db" -t -c "
            SELECT table_schema, table_name 
            FROM information_schema.tables 
            WHERE table_type = 'BASE TABLE' 
              AND table_schema NOT IN ('pg_catalog', 'information_schema', 'public')
            ORDER BY table_schema, table_name;
        " | while read -r schema table; do
            schema=$(echo "$schema" | xargs)
            table=$(echo "$table" | xargs)
            if [ -n "$schema" ] && [ -n "$table" ]; then
                echo "### \`${schema}.${table}\`"
                echo ""
                echo "\`\`\`sql"
                docker exec "$CONTAINER_NAME" psql -U "$POSTGRES_USER" -d "$db" -c "\\d ${schema}.${table}" 2>/dev/null || echo "Error describing table"
                echo "\`\`\`"
                echo ""
            fi
        done
        
    } > "$OUTPUT_FILE"
    
    SIZE=$(wc -l < "$OUTPUT_FILE")
    echo "  ✅ $OUTPUT_FILE ($SIZE lines)"
    echo ""
done

echo "✨ Schema documentation complete!"
echo ""
echo "📁 Generated files:"
ls -lh "$OUTPUT_DIR"/*.md

