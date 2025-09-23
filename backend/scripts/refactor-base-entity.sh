#!/bin/bash

# BaseEntity 리팩토링 스크립트
# 모든 엔티티 파일을 BaseEntity를 상속받도록 수정

set -e

echo "🔄 BaseEntity 리팩토링 시작..."

# 엔티티 파일들 찾기
ENTITY_FILES=$(find libs/entities -name "*.entity.ts")

# 처리된 파일 수
PROCESSED_COUNT=0
SKIPPED_COUNT=0

for file in $ENTITY_FILES; do
    echo "📝 처리 중: $file"
    
    # 이미 BaseEntity를 상속받고 있는지 확인
    if grep -q "extends BaseEntity" "$file"; then
        echo "  ⏭️  이미 BaseEntity를 상속받고 있음 - 건너뛰기"
        ((SKIPPED_COUNT++))
        continue
    fi
    
    # 임시 파일 생성
    temp_file="${file}.tmp"
    
    # BaseEntity import 추가 및 클래스 수정
    sed -E '
        # PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn import 제거
        s/@PrimaryGeneratedColumn|@CreateDateColumn|@UpdateDateColumn|@DeleteDateColumn,?//g
        s/, @PrimaryGeneratedColumn|, @CreateDateColumn|, @UpdateDateColumn|, @DeleteDateColumn//g
        s/@PrimaryGeneratedColumn|@CreateDateColumn|@UpdateDateColumn|@DeleteDateColumn//g
        
        # import 문에서 PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn 제거
        /^import {/,/} from '\''typeorm'\'';$/ {
            s/PrimaryGeneratedColumn,?//g
            s/CreateDateColumn,?//g
            s/UpdateDateColumn,?//g
            s/DeleteDateColumn,?//g
            s/, PrimaryGeneratedColumn|, CreateDateColumn|, UpdateDateColumn|, DeleteDateColumn//g
        }
        
        # BaseEntity import 추가 (typeorm import 다음에)
        /^} from '\''typeorm'\'';$/ {
            a\
import { BaseEntity } from '\''../../shared/entities/base.entity'\'';
        }
        
        # 클래스 정의에서 extends BaseEntity 추가
        /^export class [A-Za-z][A-Za-z0-9]* {/ {
            s/^export class \([A-Za-z][A-Za-z0-9]*\) {/export class \1 extends BaseEntity {/
        }
        
        # 공통 필드들 제거
        /@PrimaryGeneratedColumn/,/^[[:space:]]*id: string;$/d
        /@CreateDateColumn/,/^[[:space:]]*createdAt: Date;$/d
        /@UpdateDateColumn/,/^[[:space:]]*updatedAt: Date;$/d
        /@DeleteDateColumn/,/^[[:space:]]*deletedAt: Date[^;]*;$/d
    ' "$file" > "$temp_file"
    
    # 원본 파일과 비교하여 변경사항이 있는지 확인
    if ! diff -q "$file" "$temp_file" > /dev/null; then
        mv "$temp_file" "$file"
        echo "  ✅ 수정 완료"
        ((PROCESSED_COUNT++))
    else
        rm "$temp_file"
        echo "  ⏭️  변경사항 없음 - 건너뛰기"
        ((SKIPPED_COUNT++))
    fi
done

echo ""
echo "🎉 BaseEntity 리팩토링 완료!"
echo "📊 처리 결과:"
echo "  - 수정된 파일: $PROCESSED_COUNT개"
echo "  - 건너뛴 파일: $SKIPPED_COUNT개"
echo "  - 총 파일: $((PROCESSED_COUNT + SKIPPED_COUNT))개"
