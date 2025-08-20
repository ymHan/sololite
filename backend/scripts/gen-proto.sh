#!/usr/bin/env bash
set -euo pipefail

# ---- 경로 설정
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PROTO_DIR="${ROOT_DIR}/libs/proto"
OUT_DIR="${ROOT_DIR}/libs/generated"

# ---- node bin 찾기 (npm -> pnpm -> yarn 순)
if BIN_DIR="$(npm bin 2>/dev/null)"; then :; else BIN_DIR=""; fi
if [ -z "${BIN_DIR}" ] && command -v pnpm >/dev/null 2>&1; then BIN_DIR="$(pnpm bin)"; fi
if [ -z "${BIN_DIR}" ] && command -v yarn >/dev/null 2>&1; then BIN_DIR="$(yarn bin)"; fi

# ---- protoc 탐색 (node_modules 우선, 없으면 시스템)
PROTOC="${BIN_DIR:+$BIN_DIR/}protoc"
if [ ! -x "${PROTOC}" ]; then
  if command -v protoc >/dev/null 2>&1; then
    PROTOC="$(command -v protoc)"
  else
    echo "ERROR: protoc를 찾을 수 없습니다. npm i -D protoc 또는 시스템에 protoc 설치가 필요합니다."
    exit 1
  fi
fi

# ---- ts-proto 플러그인 탐색
TS_PROTO_PLUGIN="${BIN_DIR:+$BIN_DIR/}protoc-gen-ts_proto"
if [ ! -x "${TS_PROTO_PLUGIN}" ]; then
  if command -v protoc-gen-ts_proto >/dev/null 2>&1; then
    TS_PROTO_PLUGIN="$(command -v protoc-gen-ts_proto)"
  else
    echo "ERROR: protoc-gen-ts_proto를 찾을 수 없습니다. 다음 실행 필요: npm i -D ts-proto"
    exit 1
  fi
fi

# ---- 출력 디렉토리 생성
mkdir -p "${OUT_DIR}"

echo ">> PROTO_DIR: ${PROTO_DIR}"
echo ">> OUT_DIR  : ${OUT_DIR}"
echo ">> Using protoc: ${PROTOC}"
echo ">> Using ts-proto: ${TS_PROTO_PLUGIN}"

# ---- ts-proto 옵션 (NestJS + grpc-js)
TS_PROTO_OPTS="nestJs=true,outputServices=grpc-js,esModuleInterop=true,useDate=false,outputJsonMethods=false,unrecognizedEnum=false,exportCommonSymbols=true,env=node"

# ---- 파일 순회 (공백 안전)
# proto 하위 경로를 계산해 동일한 하위 구조로 OUT_DIR에 생성
find "${PROTO_DIR}" -type f -name "*.proto" -print0 | while IFS= read -r -d '' FILE; do
  echo "Generating: ${FILE}"
  "${PROTOC}" \
    --plugin="protoc-gen-ts_proto=${TS_PROTO_PLUGIN}" \
    --ts_proto_out="${OUT_DIR}" \
    --ts_proto_opt="${TS_PROTO_OPTS}" \
    --ts_proto_opt=fileSuffix=.pb \
    -I "${PROTO_DIR}" \
    -I node_modules/google-proto-files \
    "${FILE}"
done

echo "✅ Done. Generated files under: ${OUT_DIR}"
