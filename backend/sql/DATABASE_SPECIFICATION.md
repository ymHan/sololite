# SoloLite 데이터베이스 명세서

## 개요
SoloLite 프로젝트는 마이크로서비스 아키텍처를 기반으로 하며, 각 서비스별로 독립적인 데이터베이스를 사용합니다.

## 데이터베이스 목록

### 1. admin_service
- **목적**: 관리자 시스템 관리
- **스키마**: admin, audit, security, system
- **테이블 수**: 13개

#### 스키마별 테이블
- **admin**: admin_roles, admin_sessions, admin_users, admins, permissions, role_permissions, roles
- **audit**: admin_audit_logs
- **security**: admin_api_keys, admin_login_attempts, ip_access_control, security_policies
- **system**: system_configs

### 2. auth_service
- **목적**: 사용자 인증 및 권한 관리
- **스키마**: auth, audit, security
- **테이블 수**: 14개

#### 스키마별 테이블
- **auth**: camera_credentials, cameras, permissions, role_permissions, roles, user_roles, user_sessions, users
- **audit**: audit_logs
- **security**: api_keys, ip_access_control, login_attempts, revoked_tokens, security_policies

### 3. camera_service
- **목적**: 카메라 디바이스 및 스트림 관리
- **스키마**: camera, auth, audit, events, monitoring
- **테이블 수**: 17개

#### 스키마별 테이블
- **camera**: api_call_logs, api_endpoints, camera_sessions, devices, firmwares, model_api_support, model_capabilities, models, network_interfaces, publish_targets, stream_profiles
- **auth**: camera_credentials, cameras
- **audit**: audit_logs
- **events**: device_events
- **monitoring**: device_status_history, health_checks

### 4. bullmq_service
- **목적**: 작업 큐 및 녹화 예약 관리
- **스키마**: queue, recording, monitoring
- **테이블 수**: 6개

#### 스키마별 테이블
- **queue**: channels, job_metadata, queue_settings, queue_statistics
- **recording**: recording_reservations, reservation_logs

### 5. partner_service
- **목적**: 파트너 조직 및 API 키 관리
- **스키마**: partner, audit
- **테이블 수**: 5개

#### 스키마별 테이블
- **partner**: partner_permissions, partner_settings, partner_usage, partners
- **audit**: partner_audit_logs

### 6. wza_service
- **목적**: Wowza 서버 모니터링 및 메트릭 관리
- **스키마**: wza_monitor_service, public
- **테이블 수**: 16개

#### 스키마별 테이블
- **wza_monitor_service**: alerts, audit_logs, metrics, monitoring_configs, server_health, stream_health, streams, wowza_servers
- **public**: wowza_app_metric, wowza_app_metric_latest, wowza_metric, wowza_metric_202509, wowza_metric_latest, wowza_metric_old, wowza_node, wowza_node_partner_acl

### 7. file_upload_service
- **목적**: 파일 업로드 및 메타데이터 관리
- **스키마**: files, audit
- **테이블 수**: 2개

#### 스키마별 테이블
- **files**: file_metadata
- **audit**: file_access_logs

### 8. saga_service
- **목적**: 분산 트랜잭션 관리 (Saga 패턴)
- **스키마**: saga
- **테이블 수**: 1개

#### 스키마별 테이블
- **saga**: saga_states

## 전체 통계
- **총 데이터베이스 수**: 8개
- **총 테이블 수**: 74개
- **총 스키마 수**: 20개

## 스키마 분류

### 공통 스키마
- **audit**: 감사 로그 (6개 데이터베이스에서 사용)
- **security**: 보안 관련 (3개 데이터베이스에서 사용)
- **monitoring**: 모니터링 (2개 데이터베이스에서 사용)

### 서비스별 전용 스키마
- **admin**: 관리자 시스템
- **auth**: 인증 시스템
- **camera**: 카메라 시스템
- **queue**: 작업 큐
- **recording**: 녹화 관리
- **partner**: 파트너 관리
- **wza_monitor_service**: Wowza 모니터링
- **files**: 파일 관리
- **saga**: 분산 트랜잭션
- **events**: 이벤트 관리

## 데이터베이스 연결 정보
- **호스트**: 110.93.129.25
- **포트**: 5432 (쓰기), 5433 (읽기)
- **사용자**: postgres
- **데이터베이스별 이름**: 각 서비스명 + "_service" 접미사

## DDL 파일 위치
모든 데이터베이스의 DDL 파일은 `backend/docs/database/` 디렉토리에 저장되어 있습니다:
- admin_service.ddl.sql
- auth_service.ddl.sql
- camera_service.ddl.sql
- bullmq_service.ddl.sql
- partner_service.ddl.sql
- wza_service.ddl.sql
- file_upload_service.ddl.sql
- saga_service.ddl.sql
