# 비밀 관리 서비스 가이드

## 1. AWS Secrets Manager
```bash
# AWS CLI 설치 후
aws secretsmanager create-secret \
    --name "sololite/prod/database" \
    --description "Production database credentials" \
    --secret-string '{"username":"postgres","password":"your_password"}'

# 애플리케이션에서 사용
aws secretsmanager get-secret-value \
    --secret-id "sololite/prod/database" \
    --query SecretString --output text
```

## 2. HashiCorp Vault
```bash
# Vault 서버 설정
vault kv put secret/sololite/database \
    username=postgres \
    password=your_password

# 애플리케이션에서 사용
vault kv get -field=password secret/sololite/database
```

## 3. Azure Key Vault
```bash
# Azure CLI 설치 후
az keyvault secret set \
    --vault-name "sololite-vault" \
    --name "database-password" \
    --value "your_password"

# 애플리케이션에서 사용
az keyvault secret show \
    --vault-name "sololite-vault" \
    --name "database-password" \
    --query value --output tsv
```

## 4. Google Secret Manager
```bash
# gcloud CLI 설치 후
gcloud secrets create database-password \
    --data-file=- <<< "your_password"

# 애플리케이션에서 사용
gcloud secrets versions access latest \
    --secret="database-password"
```
