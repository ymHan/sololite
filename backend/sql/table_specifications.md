# SoloLite 테이블 명세서

## 1. Admin Service (admin_service)

### 1.1 admin 스키마

#### admin_users
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 관리자 사용자 ID |
| email | varchar(255) | UNIQUE, NOT NULL | 이메일 주소 |
| password_hash | varchar(255) | NOT NULL | 비밀번호 해시 |
| display_name | varchar(255) | | 표시명 |
| is_active | boolean | DEFAULT true | 활성 상태 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

#### admin_roles
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 역할 ID |
| name | varchar(255) | UNIQUE, NOT NULL | 역할명 |
| description | text | | 역할 설명 |
| is_system_role | boolean | DEFAULT false | 시스템 역할 여부 |
| priority | int | DEFAULT 0 | 우선순위 |
| created_by | uuid | | 생성자 ID |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

#### permissions
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 권한 ID |
| name | varchar(255) | UNIQUE, NOT NULL | 권한명 |
| description | text | | 권한 설명 |
| category | varchar(255) | NOT NULL | 권한 카테고리 |
| is_system_permission | boolean | DEFAULT false | 시스템 권한 여부 |
| created_by | uuid | | 생성자 ID |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

### 1.2 security 스키마

#### admin_api_keys
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | API 키 ID |
| key_hash | varchar(255) | UNIQUE, NOT NULL | API 키 해시 |
| name | varchar(255) | NOT NULL | API 키 이름 |
| description | text | | API 키 설명 |
| admin_user_id | uuid | NOT NULL | 관리자 사용자 ID |
| permissions | text | | 권한 목록 |
| expires_at | timestamptz | | 만료일시 |
| is_active | boolean | DEFAULT true | 활성 상태 |
| last_used_at | timestamptz | | 마지막 사용일시 |
| last_used_ip | inet | | 마지막 사용 IP |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

## 2. Auth Service (auth_service)

### 2.1 auth 스키마

#### users
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 사용자 ID |
| email | varchar(255) | UNIQUE, NOT NULL | 이메일 주소 |
| password_hash | varchar(255) | NOT NULL | 비밀번호 해시 |
| password_algo | varchar(50) | DEFAULT 'bcrypt' | 해시 알고리즘 |
| mfa_secret | varchar(255) | | MFA 시크릿 |
| mfa_enabled | boolean | DEFAULT false | MFA 활성화 여부 |
| display_name | varchar(255) | | 표시명 |
| is_system | boolean | DEFAULT false | 시스템 사용자 여부 |
| failed_login_attempts | int | DEFAULT 0 | 실패한 로그인 시도 횟수 |
| locked_until | timestamptz | | 계정 잠금 해제일시 |
| password_changed_at | timestamptz | | 비밀번호 변경일시 |
| password_expires_at | timestamptz | | 비밀번호 만료일시 |
| last_login_at | timestamptz | | 마지막 로그인일시 |
| last_login_ip | inet | | 마지막 로그인 IP |
| partner_id | uuid | | 파트너 ID |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

#### api_keys
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | API 키 ID |
| key_hash | varchar(255) | UNIQUE, NOT NULL | API 키 해시 |
| name | varchar(255) | NOT NULL | API 키 이름 |
| description | text | | API 키 설명 |
| user_id | uuid | | 사용자 ID |
| partner_id | uuid | | 파트너 ID |
| permissions | text | | 권한 목록 |
| expires_at | timestamptz | | 만료일시 |
| is_active | boolean | DEFAULT true | 활성 상태 |
| last_used_at | timestamptz | | 마지막 사용일시 |
| last_used_ip | inet | | 마지막 사용 IP |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

## 3. Camera Service (camera_service)

### 3.1 camera 스키마

#### devices
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 디바이스 ID |
| camera_key | varchar(255) | UNIQUE, NOT NULL | 카메라 키 |
| name | varchar(255) | NOT NULL | 디바이스 이름 |
| location_label | varchar(255) | | 위치 라벨 |
| install_height_m | decimal(5,2) | | 설치 높이 (미터) |
| orientation_deg | int | | 방향 (도) |
| partner_id | uuid | NOT NULL | 파트너 ID |
| model_id | uuid | NOT NULL | 모델 ID |
| credential_username | varchar(255) | | 인증 사용자명 |
| credential_password | varchar(255) | | 인증 비밀번호 |
| ip_address | inet | NOT NULL | IP 주소 |
| port | int | NOT NULL | 포트 번호 |
| firmware_version | varchar(100) | | 펌웨어 버전 |
| status | varchar(50) | DEFAULT 'offline' | 상태 |
| capabilities | jsonb | | 기능 정보 |
| settings | jsonb | | 설정 정보 |
| last_seen_at | timestamptz | | 마지막 접속일시 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

#### models
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 모델 ID |
| name | varchar(255) | NOT NULL | 모델명 |
| family | varchar(100) | NOT NULL | 모델 패밀리 |
| vendor | varchar(100) | NOT NULL | 벤더 |
| sensor_inches | decimal(3,2) | NOT NULL | 센서 크기 (인치) |
| max_resolution | varchar(20) | NOT NULL | 최대 해상도 |
| max_fps_main | int | NOT NULL | 최대 FPS |
| varifocal_range | varchar(50) | | 줌 범위 |
| aperture_max | decimal(3,1) | | 최대 조리개 |
| ir_distance_m | int | | IR 거리 (미터) |
| wdr_db | int | | WDR (dB) |
| audio_in_out | int | | 오디오 입출력 |
| alarm_in_out | int | | 알람 입출력 |
| sd_max_gb | int | | SD 카드 최대 용량 (GB) |
| protection_ip | int | | IP 보호 등급 |
| protection_ik | int | | IK 보호 등급 |
| power_12vdc | boolean | | 12V DC 전원 지원 |
| codec_support | text | | 코덱 지원 |
| onvif_profiles | jsonb | | ONVIF 프로파일 |
| protocols | text | | 지원 프로토콜 |
| operating_temp | varchar(50) | | 작동 온도 |
| total_bw_mbps | decimal(8,2) | | 총 대역폭 (Mbps) |
| model_code | varchar(100) | | 모델 코드 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

#### camera_sessions
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 세션 ID |
| session_id | text | UNIQUE, NOT NULL | 세션 식별자 |
| device_id | uuid | NOT NULL | 디바이스 ID |
| status | varchar(50) | DEFAULT 'active' | 세션 상태 |
| session_data | jsonb | | 세션 데이터 |
| started_at | timestamptz | | 시작일시 |
| ended_at | timestamptz | | 종료일시 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

## 4. Partner Service (partner_service)

### 4.1 partner 스키마

#### partners
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 파트너 ID |
| name | varchar(255) | NOT NULL | 파트너명 |
| api_key | char(64) | UNIQUE, NOT NULL | API 키 |
| api_key_expires_at | timestamptz | | API 키 만료일시 |
| is_active | boolean | DEFAULT true | 활성 상태 |
| created_by | uuid | | 생성자 ID |
| updated_by | uuid | | 수정자 ID |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

## 5. Saga Service (saga_service)

### 5.1 saga 스키마

#### saga_states
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 상태 ID |
| saga_id | varchar(255) | UNIQUE, NOT NULL | Saga 식별자 |
| status | enum | DEFAULT 'pending' | 상태 (pending, running, completed, failed, cancelled) |
| current_step | int | DEFAULT 0 | 현재 단계 |
| data | jsonb | | Saga 데이터 |
| executed_steps | text[] | DEFAULT '{}' | 실행된 단계 목록 |
| error | text | | 오류 메시지 |
| metadata | jsonb | | 메타데이터 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

## 6. File Upload Service (file_upload_service)

### 6.1 files 스키마

#### file_metadata
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 파일 ID |
| original_name | varchar(255) | NOT NULL | 원본 파일명 |
| stored_name | varchar(255) | UNIQUE, NOT NULL | 저장된 파일명 |
| extension | varchar(10) | NOT NULL | 파일 확장자 |
| mime_type | varchar(100) | NOT NULL | MIME 타입 |
| size | bigint | NOT NULL | 파일 크기 (바이트) |
| file_type | varchar(50) | NOT NULL | 파일 타입 |
| file_path | varchar(500) | NOT NULL | 파일 경로 |
| file_url | varchar(500) | NOT NULL | 파일 URL |
| hash | varchar(32) | | 파일 해시 |
| uploaded_by | uuid | | 업로드한 사용자 ID |
| status | varchar(20) | DEFAULT 'uploading' | 상태 (uploading, completed, failed, deleted) |
| description | text | | 파일 설명 |
| tags | text[] | DEFAULT '{}' | 태그 목록 |
| metadata | jsonb | | 메타데이터 |
| expires_at | timestamptz | | 만료일시 |
| download_count | int | DEFAULT 0 | 다운로드 횟수 |
| last_accessed_at | timestamptz | | 마지막 접근일시 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |

## 7. WZA Service (wza_service)

### 7.1 wza_monitor_service 스키마

#### wowza_servers
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 서버 ID |
| name | varchar(255) | NOT NULL | 서버명 |
| host | varchar(255) | NOT NULL | 호스트 |
| port | int | NOT NULL | 포트 번호 |
| username | varchar(255) | NOT NULL | 사용자명 |
| password | varchar(255) | NOT NULL | 비밀번호 |
| status | enum | DEFAULT 'offline' | 상태 (online, offline, maintenance, error) |
| version | varchar(100) | | 버전 |
| description | text | | 설명 |
| location | varchar(255) | | 위치 |
| is_active | boolean | DEFAULT true | 활성 상태 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

#### streams
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 스트림 ID |
| server_id | uuid | NOT NULL | 서버 ID |
| name | varchar(255) | NOT NULL | 스트림명 |
| application_name | varchar(255) | NOT NULL | 애플리케이션명 |
| stream_name | varchar(255) | NOT NULL | 스트림 이름 |
| status | enum | DEFAULT 'inactive' | 상태 (active, inactive, error, buffering) |
| source_url | varchar(500) | | 소스 URL |
| destination_url | varchar(500) | | 대상 URL |
| bitrate | int | | 비트레이트 |
| framerate | int | | 프레임레이트 |
| resolution | varchar(50) | | 해상도 |
| codec | varchar(50) | | 코덱 |
| connections | int | DEFAULT 0 | 연결 수 |
| bandwidth | decimal(10,2) | DEFAULT 0 | 대역폭 |
| is_recording | boolean | DEFAULT false | 녹화 여부 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

## 8. BullMQ Service (bullmq_service)

### 8.1 queue 스키마

#### job_metadata
| 컬럼명 | 데이터 타입 | 제약조건 | 설명 |
|--------|-------------|----------|------|
| id | uuid | PK, NOT NULL | 작업 ID |
| job_id | varchar(255) | UNIQUE, NOT NULL | 작업 식별자 |
| queue_name | varchar(255) | NOT NULL | 큐 이름 |
| job_type | varchar(100) | NOT NULL | 작업 타입 |
| status | varchar(50) | DEFAULT 'pending' | 상태 |
| priority | int | DEFAULT 0 | 우선순위 |
| data | jsonb | | 작업 데이터 |
| result | jsonb | | 작업 결과 |
| error | text | | 오류 메시지 |
| attempts | int | DEFAULT 0 | 시도 횟수 |
| max_attempts | int | DEFAULT 3 | 최대 시도 횟수 |
| delay | int | DEFAULT 0 | 지연 시간 (ms) |
| processed_on | timestamptz | | 처리 시작일시 |
| finished_on | timestamptz | | 처리 완료일시 |
| created_at | timestamptz | NOT NULL | 생성일시 |
| updated_at | timestamptz | NOT NULL | 수정일시 |
| deleted_at | timestamptz | | 삭제일시 (소프트 삭제) |

## 인덱스 정보

### 주요 인덱스
- **기본 키**: 모든 테이블의 `id` 컬럼
- **고유 인덱스**: `email`, `api_key`, `camera_key`, `saga_id` 등
- **복합 인덱스**: `(status, created_at)`, `(user_id, created_at)` 등
- **조건부 인덱스**: `WHERE deleted_at IS NULL` 조건의 소프트 삭제 인덱스

### 외래 키 관계
- **사용자-역할**: `users` ↔ `user_roles` ↔ `roles`
- **디바이스-모델**: `devices` ↔ `models`
- **파트너-사용자**: `partners` ↔ `users`
- **서버-스트림**: `wowza_servers` ↔ `streams`

## 트리거 정보

### 자동 업데이트 트리거
모든 테이블에 `updated_at` 컬럼 자동 업데이트 트리거가 설정되어 있습니다:
```sql
CREATE TRIGGER update_{table_name}_updated_at 
    BEFORE UPDATE ON {schema}.{table_name} 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
```

## 제약조건 정보

### 체크 제약조건
- **상태 값**: enum 타입으로 제한된 상태 값들
- **범위 값**: 숫자 컬럼의 최소/최대 값 제한
- **형식 검증**: 이메일, IP 주소 등의 형식 검증

### 고유 제약조건
- **이메일**: 사용자 이메일 주소 고유성
- **API 키**: API 키 해시 고유성
- **카메라 키**: 카메라 디바이스 키 고유성
