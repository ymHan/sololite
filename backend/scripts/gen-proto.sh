#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PROTO_DIR="$ROOT_DIR/libs/proto"
OUT_DIR="$ROOT_DIR/libs/generated"

NPM_BIN="$(npm bin)"
PROTOC_BIN="${PROTOC_BIN:-$NPM_BIN/protoc}"
TS_PROTO_BIN="${TS_PROTO_BIN:-$NPM_BIN/protoc-gen-ts_proto}"
GOOGLE_PROTO_DIR="$ROOT_DIR/node_modules/google-proto-files"  # ← 추가

echo ">> PROTO_DIR: $PROTO_DIR"
echo ">> OUT_DIR  : $OUT_DIR"
echo ">> Using protoc: $PROTOC_BIN"
echo ">> Using ts-proto: $TS_PROTO_BIN"

mkdir -p "$OUT_DIR"

find "$PROTO_DIR" -name '*.proto' | while read -r proto; do
  echo "Generating: $proto"
  "$PROTOC_BIN" \
    --plugin="protoc-gen-ts_proto=$TS_PROTO_BIN" \
    --ts_proto_out="$OUT_DIR" \
    --ts_proto_opt=nestJs=true,outputServices=grpc-js,esModuleInterop=true,useDate=false,outputJsonMethods=false,unrecognizedEnum=false,exportCommonSymbols=true,env=node,fileSuffix=.pb \
    -I "$PROTO_DIR" \
    $( [ -d "$GOOGLE_PROTO_DIR" ] && echo -I "$GOOGLE_PROTO_DIR" ) \
    "$proto"
done

echo "✅ Done. Generated files under: $OUT_DIR"
