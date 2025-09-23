#!/usr/bin/env python3
"""
BaseEntity 리팩토링 후처리 스크립트
남은 문제들을 해결
"""

import os
import re
import glob
from pathlib import Path

def fix_remaining_issues(file_path):
    """남은 문제들을 수정"""
    print(f"🔧 수정 중: {file_path}")
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    
    # @PrimaryGeneratedColumn() ... id: number; 패턴 제거
    content = re.sub(r'@PrimaryGeneratedColumn\([^)]*\)\s*\n\s*id: number;\s*\n', '', content)
    
    # @CreateDateColumn() ... created_at: Date; 패턴 제거
    content = re.sub(r'@CreateDateColumn\([^)]*\)\s*\n\s*created_at: Date;\s*\n', '', content)
    
    # @UpdateDateColumn() ... updated_at: Date; 패턴 제거
    content = re.sub(r'@UpdateDateColumn\([^)]*\)\s*\n\s*updated_at: Date;\s*\n', '', content)
    
    # @DeleteDateColumn() ... deleted_at: Date; 패턴 제거
    content = re.sub(r'@DeleteDateColumn\([^)]*\)\s*\n\s*deleted_at: Date[^;]*;\s*\n', '', content)
    
    # @Index() 데코레이터가 혼자 있는 경우 제거
    content = re.sub(r'@Index\(\)\s*\n', '', content)
    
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
    print("🔧 BaseEntity 리팩토링 후처리 시작...")
    
    # 엔티티 파일들 찾기
    entity_files = glob.glob('libs/entities/**/*.entity.ts', recursive=True)
    
    processed_count = 0
    skipped_count = 0
    
    for file_path in entity_files:
        try:
            if fix_remaining_issues(file_path):
                processed_count += 1
            else:
                skipped_count += 1
        except Exception as e:
            print(f"  ❌ 오류 발생: {e}")
            skipped_count += 1
    
    print("")
    print("🎉 BaseEntity 리팩토링 후처리 완료!")
    print("📊 처리 결과:")
    print(f"  - 수정된 파일: {processed_count}개")
    print(f"  - 건너뛴 파일: {skipped_count}개")
    print(f"  - 총 파일: {processed_count + skipped_count}개")

if __name__ == "__main__":
    main()
