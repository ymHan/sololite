#!/bin/bash

# API 키 생성 스크립트
# 사용법: ./create-api-key.sh <owner_type> <owner_id> [name] [scopes]

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 파라미터 검증
if [ $# -lt 2 ]; then
    echo -e "${RED}사용법: $0 <owner_type> <owner_id> [name] [scopes]${NC}"
    echo ""
    echo "예시:"
    echo "  $0 partner 123e4567-e89b-12d3-a456-426614174000 'My Partner Key' 'camera:read,camera:write'"
    echo "  $0 system null 'System Key' '*'"
    echo ""
    echo "owner_type: user, partner, system, service"
    echo "owner_id: UUID 또는 'null' (시스템 키의 경우)"
    echo "name: API 키 이름 (선택사항)"
    echo "scopes: 스코프 목록, 쉼표로 구분 (선택사항, 기본값: '*')"
    exit 1
fi

OWNER_TYPE=$1
OWNER_ID=$2
NAME=${3:-"Generated API Key"}
SCOPES=${4:-"*"}

# owner_type 검증
if [[ ! "$OWNER_TYPE" =~ ^(user|partner|system|service)$ ]]; then
    echo -e "${RED}오류: owner_type은 user, partner, system, service 중 하나여야 합니다.${NC}"
    exit 1
fi

# owner_id 검증 (null이 아닌 경우 UUID 형식 확인)
if [ "$OWNER_ID" != "null" ]; then
    if [[ ! "$OWNER_ID" =~ ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$ ]]; then
        echo -e "${RED}오류: owner_id는 유효한 UUID 형식이어야 합니다.${NC}"
        exit 1
    fi
fi

echo -e "${BLUE}API 키 생성 중...${NC}"
echo "  소유자 타입: $OWNER_TYPE"
echo "  소유자 ID: $OWNER_ID"
echo "  이름: $NAME"
echo "  스코프: $SCOPES"
echo ""

# Node.js 스크립트로 API 키 생성
cat > /tmp/create-api-key.js << EOF
const crypto = require('crypto');

function generateApiKey() {
    const keyId = 'sk_live_' + crypto.randomBytes(9).toString('base64url');
    const keySecret = crypto.randomBytes(36).toString('base64url');
    const keySecretHash = crypto.createHash('sha256').update(keySecret).digest('hex');
    const keyValue = \`\${keyId}.\${keySecret}\`;
    
    return {
        keyId,
        keySecret,
        keySecretHash,
        keyValue
    };
}

const result = generateApiKey();

console.log(JSON.stringify({
    keyId: result.keyId,
    keySecretHash: result.keySecretHash,
    keyValue: result.keyValue,
    ownerType: '$OWNER_TYPE',
    ownerId: '$OWNER_ID' === 'null' ? null : '$OWNER_ID',
    name: '$NAME',
    scopes: '$SCOPES'.split(',').map(s => s.trim()),
    createdAt: new Date().toISOString()
}, null, 2));
EOF

# API 키 생성
API_KEY_DATA=$(node /tmp/create-api-key.js)
rm -f /tmp/create-api-key.js

# 결과 출력
echo -e "${GREEN}✅ API 키가 성공적으로 생성되었습니다!${NC}"
echo ""
echo -e "${YELLOW}📋 생성된 API 키 정보:${NC}"
echo "$API_KEY_DATA" | jq '.'

# 데이터베이스에 삽입할 SQL 생성
KEY_DATA=$(echo "$API_KEY_DATA" | jq -r '.')
KEY_ID=$(echo "$KEY_DATA" | jq -r '.keyId')
KEY_SECRET_HASH=$(echo "$KEY_DATA" | jq -r '.keySecretHash')
KEY_VALUE=$(echo "$KEY_DATA" | jq -r '.keyValue')
OWNER_TYPE_DB=$(echo "$KEY_DATA" | jq -r '.ownerType')
OWNER_ID_DB=$(echo "$KEY_DATA" | jq -r '.ownerId')
NAME_DB=$(echo "$KEY_DATA" | jq -r '.name')
SCOPES_DB=$(echo "$KEY_DATA" | jq -r '.scopes | join(",")')

cat > /tmp/insert-api-key.sql << EOF
-- API 키 삽입 SQL
INSERT INTO api_keys (
    id,
    owner_type,
    owner_id,
    key_id,
    key_secret_hash,
    name,
    scopes,
    is_active,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    '$OWNER_TYPE_DB',
    $(if [ "$OWNER_ID_DB" = "null" ]; then echo "NULL"; else echo "'$OWNER_ID_DB'"; fi),
    '$KEY_ID',
    '$KEY_SECRET_HASH',
    '$NAME_DB',
    ARRAY['$SCOPES_DB'],
    true,
    now(),
    now()
);
EOF

echo ""
echo -e "${YELLOW}🗄️  데이터베이스 삽입 SQL:${NC}"
cat /tmp/insert-api-key.sql

echo ""
echo -e "${BLUE}💾 데이터베이스에 삽입하려면:${NC}"
echo "psql -h <host> -U <user> -d <database> -f /tmp/insert-api-key.sql"

echo ""
echo -e "${RED}⚠️  주의사항:${NC}"
echo "1. API 키 값은 이번에만 표시됩니다. 안전한 곳에 저장하세요."
echo "2. API 키 값: $KEY_VALUE"
echo "3. 이 키를 사용하여 API에 인증할 수 있습니다."

# 임시 파일 정리
rm -f /tmp/insert-api-key.sql
