#!/bin/bash
set -e

# 사용법: ./generate_tls.sh <vlan-dir>
if [ $# -ne 1 ]; then
  echo "❗ 사용법: $0 <vlan-dir>"
  exit 1
fi

VLAN_DIR="$1"
INVENTORY_FILE="../$VLAN_DIR/inventory/hosts"
ROOT_CA_DIR="../$VLAN_DIR/files/ca"
ROOT_CA_KEY="$ROOT_CA_DIR/rootCA.key"
ROOT_CA_CRT="$ROOT_CA_DIR/rootCA.crt"

# VLAN 그룹 추출 (첫 [vlan*] 그룹만 사용)
VLAN_GROUP=$(grep -Eo '^\[vlan[0-9]+\]' "$INVENTORY_FILE" | head -n 1 | tr -d '[]')
if [ -z "$VLAN_GROUP" ]; then
  echo "❗ inventory/hosts에 [vlanXX] 그룹이 없습니다"
  exit 1
fi

# 호스트 추출 (빈 줄, 주석, 그룹 제외)
HOSTS=($(awk "/\[$VLAN_GROUP\]/ {flag=1; next} /^\[/ {flag=0} flag && NF && \$1 !~ /^#/" "$INVENTORY_FILE" | awk '{print $1}'))

if [ ${#HOSTS[@]} -eq 0 ]; then
  echo "❗ 추출된 호스트가 없습니다"
  exit 1
fi

echo "🔎 VLAN 그룹: [$VLAN_GROUP]"
echo "📡 대상 호스트:"
printf " - %s\n" "${HOSTS[@]}"

# 1. 루트 CA가 없으면 생성
if [[ ! -f "$ROOT_CA_KEY" || ! -f "$ROOT_CA_CRT" ]]; then
  echo "🔐 루트 CA 생성 중..."
  mkdir -p "$ROOT_CA_DIR"
  openssl genrsa -out "$ROOT_CA_KEY" 4096
  openssl req -x509 -new -nodes -key "$ROOT_CA_KEY" -sha256 -days 3650 \
    -out "$ROOT_CA_CRT" -subj "/C=KR/ST=Seoul/O=SoloLite/CN=SoloLite-RootCA"
else
  echo "✅ 기존 루트 CA 존재: $ROOT_CA_CRT"
fi

# 2. 서버별 인증서 생성
for HOST in "${HOSTS[@]}"; do
  echo "📦 $HOST 인증서 생성 중..."
  HOST_DIR="$ROOT_CA_DIR/$HOST"
  mkdir -p "$HOST_DIR"

  openssl genrsa -out "$HOST_DIR/server.key" 2048
  openssl req -new -key "$HOST_DIR/server.key" -out "$HOST_DIR/server.csr" \
    -subj "/C=KR/ST=Seoul/O=SoloLite/CN=$HOST"

  openssl x509 -req -in "$HOST_DIR/server.csr" -CA "$ROOT_CA_CRT" -CAkey "$ROOT_CA_KEY" \
    -CAcreateserial -out "$HOST_DIR/server.crt" -days 825 -sha256

  cp "$ROOT_CA_CRT" "$HOST_DIR/rootCA.crt"
  rm -f "$HOST_DIR/server.csr"
done

echo -e "\n✅ 모든 인증서 생성 완료!"
