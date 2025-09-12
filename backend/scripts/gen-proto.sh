#!/usr/bin/env bash
set -euo pipefail

echo "🚀 gen-proto.sh 시작..."

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PROTO_DIR="$ROOT_DIR/libs/proto"
OUT_DIR="$ROOT_DIR/libs/generated"

echo "📁 ROOT_DIR: $ROOT_DIR"
echo "📁 PROTO_DIR: $PROTO_DIR"
echo "📁 OUT_DIR: $OUT_DIR"

# 디렉토리 존재 확인
if [ ! -d "$PROTO_DIR" ]; then
    echo "❌ PROTO_DIR이 존재하지 않습니다: $PROTO_DIR"
    exit 1
fi

# node_modules/.bin 경로 직접 사용
NPM_BIN="$ROOT_DIR/node_modules/.bin"
PROTOC_BIN="$NPM_BIN/protoc"
TS_PROTO_BIN="$NPM_BIN/protoc-gen-ts_proto"
GOOGLE_PROTO_DIR="$ROOT_DIR/node_modules/google-proto-files"

echo "🔧 NPM_BIN: $NPM_BIN"
echo "🔧 PROTOC_BIN: $PROTOC_BIN"
echo "🔧 TS_PROTO_BIN: $TS_PROTO_BIN"
echo "🔧 GOOGLE_PROTO_DIR: $GOOGLE_PROTO_DIR"

# 바이너리 존재 확인
if [ ! -f "$PROTOC_BIN" ]; then
    echo "❌ protoc 바이너리를 찾을 수 없습니다: $PROTOC_BIN"
    exit 1
fi

if [ ! -f "$TS_PROTO_BIN" ]; then
    echo "❌ ts-proto 바이너리를 찾을 수 없습니다: $TS_PROTO_BIN"
    exit 1
fi

echo ">> PROTO_DIR: $PROTO_DIR"
echo ">> OUT_DIR  : $OUT_DIR"
echo ">> Using protoc: $PROTOC_BIN"
echo ">> Using ts-proto: $TS_PROTO_BIN"

mkdir -p "$OUT_DIR"

# proto 파일 찾기
echo "🔍 proto 파일 검색 중..."
find "$PROTO_DIR" -name '*.proto' | while read -r proto; do
  echo "📝 Generating: $proto"
  "$PROTOC_BIN" \
    --plugin="protoc-gen-ts_proto=$TS_PROTO_BIN" \
    --ts_proto_out="$OUT_DIR" \
    --ts_proto_opt=nestJs=true,outputServices=grpc-js,esModuleInterop=true,useDate=false,outputJsonMethods=false,unrecognizedEnum=false,exportCommonSymbols=true,env=node,fileSuffix=.pb \
    -I "$PROTO_DIR" \
    $( [ -d "$GOOGLE_PROTO_DIR" ] && echo -I "$GOOGLE_PROTO_DIR" ) \
    "$proto"
done

echo "✅ Done. Generated files under: $OUT_DIR"
echo "📁 생성된 파일들:"
ls -la "$OUT_DIR" || echo "출력 디렉토리가 비어있습니다."
