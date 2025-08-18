#!/usr/bin/env bash
set -euo pipefail

# ----- 설정 -----
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROTO_DIR="${ROOT_DIR}/libs/proto"
OUT_DIR="${ROOT_DIR}/libs/generated"

# ts-proto 플러그인 경로 추적 (pnpm/npm/yarn 어떤걸 쓰든 동작)
BIN_DIR="$(node -p 'require(\"child_process\").execSync(\"npm bin\", {stdio:[0,\"pipe\",2]}).toString().trim()' 2>/dev/null || true)"
if [[ -z "${BIN_DIR}" || ! -x "${BIN_DIR}/protoc-gen-ts_proto" ]]; then
  # pnpm 우선 시도
  if command -v pnpm >/dev/null 2>&1; then
    BIN_DIR="$(pnpm bin)"
  fi
fi

TS_PROTO_PLUGIN="${BIN_DIR}/protoc-gen-ts_proto"
if [[ ! -x "${TS_PROTO_PLUGIN}" ]]; then
  echo "ERROR: protoc-gen-ts_proto 플러그인을 찾을 수 없습니다. ts-proto가 설치되었는지 확인하세요."
  echo "  예) pnpm add -D ts-proto"
  exit 1
fi

# npm 패키지로 설치된 protoc 바이너리 우선 사용 (없으면 시스템 것 사용)
if [[ -x "${BIN_DIR}/protoc" ]]; then
  PROTOC="${BIN_DIR}/protoc"
else
  PROTOC="$(command -v protoc || true)"
fi

if [[ -z "${PROTOC}" ]]; then
  echo "ERROR: protoc 바이너리를 찾을 수 없습니다. protoc를 설치하세요."
  exit 1
fi

# 출력 디렉터리 준비
mkdir -p "${OUT_DIR}"

# ts-proto 옵션 (NestJS + grpc-js)
TS_PROTO_OPTS=$(
  cat <<'EOF'
nestjs=true,
outputServices=grpc-js,
addGrpcMetadata=true,
env=node,
esModuleInterop=true,
useExactTypes=false,
oneof=unions,
outputJsonMethods=false,
outputClientImpl=false
EOF
)
TS_PROTO_OPTS="$(echo "${TS_PROTO_OPTS}" | tr -d '\n' | tr -d ' ')"

echo ">> PROTO_DIR: ${PROTO_DIR}"
echo ">> OUT_DIR  : ${OUT_DIR}"
echo ">> Using protoc: ${PROTOC}"
echo ">> Using ts-proto: ${TS_PROTO_PLUGIN}"
echo ">> ts-proto opts: ${TS_PROTO_OPTS}"
echo

# protoc 실행
# -I include 경로를 루트 하나로 고정하면 하위 폴더 구조가 OUT_DIR에 유지됩니다.
"${PROTOC}" \
  -I "${PROTO_DIR}" \
  --plugin="protoc-gen-ts_proto=${TS_PROTO_PLUGIN}" \
  --ts_proto_out="${OUT_DIR}" \
  --ts_proto_opt="${TS_PROTO_OPTS}" \
  $(find "${PROTO_DIR}" -type f -name '*.proto' -print)

echo
echo "✅ proto 변환 완료 -> ${OUT_DIR}"
