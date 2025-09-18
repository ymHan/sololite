#!/bin/bash

# Proto 파일 컴파일 스크립트
# TypeScript, JavaScript, Go, Java 등 다양한 언어로 컴파일 가능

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
if [ -f "./node_modules/.bin/protoc" ]; then
    echo -e "${YELLOW}📝 TypeScript 컴파일 중...${NC}"
    
    # 모든 proto 파일 컴파일
    for proto_dir in "$PROTO_DIR"/*; do
        if [ -d "$proto_dir" ]; then
            service_name=$(basename "$proto_dir")
            echo -e "${BLUE}  📁 $service_name 서비스 컴파일 중...${NC}"
            
            # TypeScript 컴파일
            if ls "$proto_dir"/*.proto 1> /dev/null 2>&1; then
                # 출력 디렉토리 생성
                mkdir -p "$OUTPUT_DIR/typescript/$service_name"
                
                ./node_modules/.bin/protoc \
                    --plugin=protoc-gen-ts=./node_modules/.bin/protoc-gen-ts \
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
    echo -e "${YELLOW}💡 설치 방법: npm install --save-dev @protobuf-ts/protoc${NC}"
fi

# Go 컴파일
if command -v protoc-gen-go &> /dev/null; then
    echo -e "${YELLOW}🐹 Go 컴파일 중...${NC}"
    
    # common proto 컴파일
    protoc \
        --plugin=protoc-gen-go=./bin/protoc-gen-go \
        --go_out="$OUTPUT_DIR/go" \
        --go_opt=paths=source_relative \
        --proto_path="$PROTO_DIR" \
        "$PROTO_DIR"/common/*.proto \
        "$PROTO_DIR"/basic-service/*.proto
    
    echo -e "${GREEN}✅ Go 컴파일 완료${NC}"
else
    echo -e "${RED}❌ protoc-gen-go가 설치되지 않았습니다.${NC}"
    echo -e "${YELLOW}💡 설치 방법: go install google.golang.org/protobuf/cmd/protoc-gen-go@latest${NC}"
fi

# Java 컴파일
if command -v protoc-gen-grpc-java &> /dev/null; then
    echo -e "${YELLOW}☕ Java 컴파일 중...${NC}"
    
    # common proto 컴파일
    protoc \
        --plugin=protoc-gen-grpc-java=./bin/protoc-gen-grpc-java \
        --java_out="$OUTPUT_DIR/java" \
        --grpc-java_out="$OUTPUT_DIR/java" \
        --proto_path="$PROTO_DIR" \
        "$PROTO_DIR"/common/*.proto \
        "$PROTO_DIR"/basic-service/*.proto
    
    echo -e "${GREEN}✅ Java 컴파일 완료${NC}"
else
    echo -e "${RED}❌ protoc-gen-grpc-java가 설치되지 않았습니다.${NC}"
    echo -e "${YELLOW}💡 설치 방법: Maven 또는 Gradle을 통해 grpc-java 플러그인 설치${NC}"
fi

echo -e "${GREEN}🎉 모든 Proto 파일 컴파일 완료!${NC}"
echo -e "${GREEN}📁 출력 디렉토리: $OUTPUT_DIR${NC}"
