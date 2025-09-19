#!/bin/bash

# Proto 파일 컴파일 스크립트
# TypeScript, JavaScript, Go, Java 등 다양한 언어로 컴파일 가능
#
# 지원하는 서비스들:
# - admin-service: 관리자 계정/권한/세션 관리
# - auth-service: 사용자 인증/권한/세션 관리
# - basic-service: 기본 작업 관리
# - bullmq-service: 녹화 예약 관리
# - camera-service: 카메라 장치 관리
# - media-service: 미디어 파일 관리
# - partner-service: 파트너/기관 관리
# - saga-service: 분산 트랜잭션 관리
# - wza-service: Wowza 서버 모니터링

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Proto 파일 컴파일 시작...${NC}"

# 프로젝트 루트 디렉토리
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PROTO_DIR="$PROJECT_ROOT/libs/proto"
OUTPUT_DIR="$PROJECT_ROOT/libs/generated"

# 출력 디렉토리 생성
mkdir -p "$OUTPUT_DIR"

# 타임스탬프
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')
echo -e "${BLUE}📅 컴파일 시간: $TIMESTAMP${NC}"

# TypeScript/JavaScript 컴파일
if command -v protoc &> /dev/null; then
    echo -e "${YELLOW}📝 TypeScript 컴파일 중...${NC}"
    
    # protoc-gen-ts 플러그인 확인
    if [ -f "$PROJECT_ROOT/node_modules/.bin/protoc-gen-ts" ]; then
        PROTOC_GEN_TS="$PROJECT_ROOT/node_modules/.bin/protoc-gen-ts"
    elif command -v protoc-gen-ts &> /dev/null; then
        PROTOC_GEN_TS="protoc-gen-ts"
    else
        echo -e "${RED}❌ protoc-gen-ts가 설치되지 않았습니다.${NC}"
        echo -e "${YELLOW}💡 설치 방법: pnpm add -D protoc-gen-ts -w${NC}"
        exit 1
    fi
    
    # 모든 proto 파일 컴파일
    for proto_dir in "$PROTO_DIR"/*; do
        if [ -d "$proto_dir" ]; then
            service_name=$(basename "$proto_dir")
            echo -e "${BLUE}  📁 $service_name 서비스 컴파일 중...${NC}"
            
            # TypeScript 컴파일
            if ls "$proto_dir"/*.proto 1> /dev/null 2>&1; then
                # 출력 디렉토리 생성
                mkdir -p "$OUTPUT_DIR/typescript/$service_name"
                
                protoc \
                    --plugin=protoc-gen-ts="$PROTOC_GEN_TS" \
                    --ts_out="$OUTPUT_DIR/typescript/$service_name" \
                    --proto_path="$PROTO_DIR" \
                    "$proto_dir"/*.proto
                echo -e "${GREEN}    ✅ $service_name 컴파일 완료${NC}"
            else
                echo -e "${YELLOW}    ⚠️  $service_name: proto 파일 없음${NC}"
            fi
        fi
    done
    
    echo -e "${GREEN}✅ TypeScript 컴파일 완료${NC}"
else
    echo -e "${RED}❌ protoc가 설치되지 않았습니다.${NC}"
    echo -e "${YELLOW}💡 설치 방법: sudo apt-get install protobuf-compiler${NC}"
fi

# Go 컴파일
if command -v protoc-gen-go &> /dev/null; then
    echo -e "${YELLOW}🐹 Go 컴파일 중...${NC}"
    
    # 모든 서비스 proto 컴파일
    for proto_dir in "$PROTO_DIR"/*; do
        if [ -d "$proto_dir" ]; then
            service_name=$(basename "$proto_dir")
            echo -e "${BLUE}  📁 $service_name 서비스 Go 컴파일 중...${NC}"
            
            if ls "$proto_dir"/*.proto 1> /dev/null 2>&1; then
                mkdir -p "$OUTPUT_DIR/go/$service_name"
                
                protoc \
                    --plugin=protoc-gen-go=./bin/protoc-gen-go \
                    --go_out="$OUTPUT_DIR/go/$service_name" \
                    --go_opt=paths=source_relative \
                    --proto_path="$PROTO_DIR" \
                    "$proto_dir"/*.proto
                echo -e "${GREEN}    ✅ $service_name Go 컴파일 완료${NC}"
            fi
        fi
    done
    
    echo -e "${GREEN}✅ Go 컴파일 완료${NC}"
else
    echo -e "${RED}❌ protoc-gen-go가 설치되지 않았습니다.${NC}"
    echo -e "${YELLOW}💡 설치 방법: go install google.golang.org/protobuf/cmd/protoc-gen-go@latest${NC}"
fi

# Java 컴파일
if command -v protoc-gen-grpc-java &> /dev/null; then
    echo -e "${YELLOW}☕ Java 컴파일 중...${NC}"
    
    # 모든 서비스 proto 컴파일
    for proto_dir in "$PROTO_DIR"/*; do
        if [ -d "$proto_dir" ]; then
            service_name=$(basename "$proto_dir")
            echo -e "${BLUE}  📁 $service_name 서비스 Java 컴파일 중...${NC}"
            
            if ls "$proto_dir"/*.proto 1> /dev/null 2>&1; then
                mkdir -p "$OUTPUT_DIR/java/$service_name"
                
                protoc \
                    --plugin=protoc-gen-grpc-java=./bin/protoc-gen-grpc-java \
                    --java_out="$OUTPUT_DIR/java/$service_name" \
                    --grpc-java_out="$OUTPUT_DIR/java/$service_name" \
                    --proto_path="$PROTO_DIR" \
                    "$proto_dir"/*.proto
                echo -e "${GREEN}    ✅ $service_name Java 컴파일 완료${NC}"
            fi
        fi
    done
    
    echo -e "${GREEN}✅ Java 컴파일 완료${NC}"
else
    echo -e "${RED}❌ protoc-gen-grpc-java가 설치되지 않았습니다.${NC}"
    echo -e "${YELLOW}💡 설치 방법: Maven 또는 Gradle을 통해 grpc-java 플러그인 설치${NC}"
fi

echo -e "${GREEN}🎉 모든 Proto 파일 컴파일 완료!${NC}"
echo -e "${GREEN}📁 출력 디렉토리: $OUTPUT_DIR${NC}"
