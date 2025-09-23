#!/usr/bin/env python3
"""
필드명 수정 스크립트
created_at, updated_at, deleted_at을 createdAt, updatedAt, deletedAt으로 변경
"""

import os
import re
import glob
from pathlib import Path

def fix_field_names(file_path):
    """필드명 수정"""
    print(f"🔧 필드명 수정 중: {file_path}")
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    
    # 필드명 변경
    content = re.sub(r'\bcreated_at\b', 'createdAt', content)
    content = re.sub(r'\bupdated_at\b', 'updatedAt', content)
    content = re.sub(r'\bdeleted_at\b', 'deletedAt', content)
    
    # 파일 쓰기
    if content != original_content:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print("  ✅ 수정 완료")
        return True
    else:
        print("  ⏭️  변경사항 없음")
        return False

def main():
    """메인 함수"""
    print("🔧 필드명 수정 시작...")
    
    # 엔티티 파일들 찾기
    entity_files = glob.glob('libs/entities/**/*.entity.ts', recursive=True)
    
    processed_count = 0
    skipped_count = 0
    
    for file_path in entity_files:
        try:
            if fix_field_names(file_path):
                processed_count += 1
            else:
                skipped_count += 1
        except Exception as e:
            print(f"  ❌ 오류 발생: {e}")
            skipped_count += 1
    
    print("")
    print("🎉 필드명 수정 완료!")
    print("📊 처리 결과:")
    print(f"  - 수정된 파일: {processed_count}개")
    print(f"  - 건너뛴 파일: {skipped_count}개")
    print(f"  - 총 파일: {processed_count + skipped_count}개")

if __name__ == "__main__":
    main()
