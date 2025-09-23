#!/usr/bin/env python3
"""
BaseEntity 리팩토링 스크립트
모든 엔티티 파일을 BaseEntity를 상속받도록 수정
"""

import os
import re
import glob
from pathlib import Path

def refactor_entity_file(file_path):
    """단일 엔티티 파일을 리팩토링"""
    print(f"📝 처리 중: {file_path}")
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 이미 BaseEntity를 상속받고 있는지 확인
    if 'extends BaseEntity' in content:
        print("  ⏭️  이미 BaseEntity를 상속받고 있음 - 건너뛰기")
        return False
    
    # BaseEntity import 추가
    if 'import { BaseEntity }' not in content:
        # typeorm import 다음에 BaseEntity import 추가
        typeorm_import_pattern = r"(} from 'typeorm';)"
        base_entity_import = r"\1\nimport { BaseEntity } from '../../shared/entities/base.entity';"
        content = re.sub(typeorm_import_pattern, base_entity_import, content)
    
    # import 문에서 공통 데코레이터들 제거
    import_pattern = r"import\s*{\s*([^}]+)\s*}\s*from\s*'typeorm';"
    match = re.search(import_pattern, content)
    if match:
        imports = match.group(1)
        # PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn 제거
        imports = re.sub(r'\b(PrimaryGeneratedColumn|CreateDateColumn|UpdateDateColumn|DeleteDateColumn)\b,?\s*', '', imports)
        imports = re.sub(r',\s*(PrimaryGeneratedColumn|CreateDateColumn|UpdateDateColumn|DeleteDateColumn)\b', '', imports)
        imports = imports.strip()
        if imports.endswith(','):
            imports = imports[:-1]
        
        new_import = f"import {{\n  {imports}\n}} from 'typeorm';"
        content = re.sub(import_pattern, new_import, content)
    
    # 클래스 정의에서 extends BaseEntity 추가
    class_pattern = r"(export class \w+)\s*\{"
    content = re.sub(class_pattern, r"\1 extends BaseEntity {", content)
    
    # 공통 필드들 제거
    # @PrimaryGeneratedColumn('uuid') ... id: string; 패턴 제거
    content = re.sub(r'@PrimaryGeneratedColumn\([^)]*\)\s*\n\s*id: string;\s*\n', '', content)
    
    # @CreateDateColumn() ... createdAt: Date; 패턴 제거
    content = re.sub(r'@CreateDateColumn\([^)]*\)\s*\n\s*createdAt: Date;\s*\n', '', content)
    
    # @UpdateDateColumn() ... updatedAt: Date; 패턴 제거
    content = re.sub(r'@UpdateDateColumn\([^)]*\)\s*\n\s*updatedAt: Date;\s*\n', '', content)
    
    # @DeleteDateColumn() ... deletedAt: Date; 패턴 제거
    content = re.sub(r'@DeleteDateColumn\([^)]*\)\s*\n\s*deletedAt: Date[^;]*;\s*\n', '', content)
    
    # 파일 쓰기
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print("  ✅ 수정 완료")
    return True

def main():
    """메인 함수"""
    print("🔄 BaseEntity 리팩토링 시작...")
    
    # 엔티티 파일들 찾기
    entity_files = glob.glob('libs/entities/**/*.entity.ts', recursive=True)
    
    processed_count = 0
    skipped_count = 0
    
    for file_path in entity_files:
        try:
            if refactor_entity_file(file_path):
                processed_count += 1
            else:
                skipped_count += 1
        except Exception as e:
            print(f"  ❌ 오류 발생: {e}")
            skipped_count += 1
    
    print("")
    print("🎉 BaseEntity 리팩토링 완료!")
    print("📊 처리 결과:")
    print(f"  - 수정된 파일: {processed_count}개")
    print(f"  - 건너뛴 파일: {skipped_count}개")
    print(f"  - 총 파일: {processed_count + skipped_count}개")

if __name__ == "__main__":
    main()
