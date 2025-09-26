-- DH-IPC-HDBW4841R-ZAS 카메라 정보 INSERT 쿼리
-- 작성일: 2024-01-15
-- 카메라 모델: Dahua DH-IPC-HDBW4841R-ZAS (돔 카메라)
-- 수정일: 2025-09-26 (실제 테이블 구조에 맞게 수정)

-- =====================================================================
-- 1. MODELS 테이블에 카메라 모델 정보 삽입
-- =====================================================================

INSERT INTO camera.models (
    id,
    vendor,
    family,
    model_code,
    mount,
    sensor_inches,
    max_resolution,
    max_fps_main,
    varifocal_range,
    aperture_max,
    ir_distance_m,
    wdr_db,
    audio_in_out,
    alarm_in_out,
    sd_max_gb,
    protection_ip,
    protection_ik,
    poe,
    power_12vdc,
    codec_support,
    onvif_profiles,
    protocols,
    operating_temp,
    total_bw_mbps,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- UUID 자동 생성
    'Dahua', -- 제조사
    'IPC', -- 제품군
    'IPC-HDBW4841R-ZAS', -- 모델 코드
    'dome', -- 마운트 타입 (돔 카메라)
    0.357, -- 센서 크기 (1/2.8인치 = 0.357)
    '4MP', -- 최대 해상도 (4메가픽셀)
    25, -- 최대 프레임레이트 (25fps)
    '2.7-13.5mm', -- 가변 초점 범위 (전동 가변 초점)
    'F1.5', -- 최대 조리개
    40, -- IR 거리 (40미터)
    120, -- WDR 성능 (120dB)
    '1in/1out', -- 오디오 입출력
    '1in/1out', -- 알람 입출력
    256, -- 최대 SD 카드 용량 (256GB)
    'IP67', -- IP 보호 등급
    'IK10', -- IK 보호 등급
    true, -- PoE 지원
    true, -- 12V DC 지원
    ARRAY['H.264', 'H.265', 'MJPEG'], -- 지원 코덱
    ARRAY['Profile S', 'Profile G'], -- ONVIF 프로필
    ARRAY['HTTP', 'RTSP', 'ONVIF'], -- 지원 프로토콜
    '-30°C ~ +60°C', -- 작동 온도 범위
    100, -- 총 대역폭 (100Mbps)
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 2. MODEL_CAPABILITIES 테이블에 모델 기능 정보 삽입
-- =====================================================================

INSERT INTO camera.model_capabilities (
    id,
    model_id,
    max_resolution_width,
    max_resolution_height,
    max_frame_rate,
    supported_codecs,
    supported_protocols,
    has_audio,
    has_ptz,
    has_ir,
    has_wdr,
    has_ai_detection,
    max_channels,
    storage_capacity_gb,
    power_consumption_w,
    operating_temperature_min,
    operating_temperature_max,
    ip_rating,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.models WHERE model_code = 'IPC-HDBW4841R-ZAS' AND vendor = 'Dahua' LIMIT 1), -- 모델 ID 참조
    2688, -- 최대 해상도 너비 (4MP)
    1520, -- 최대 해상도 높이 (4MP)
    25, -- 최대 프레임레이트
    ARRAY['H.264', 'H.265', 'MJPEG'], -- 지원 코덱
    ARRAY['HTTP', 'RTSP', 'ONVIF'], -- 지원 프로토콜
    true, -- 오디오 지원
    false, -- PTZ 지원 (고정 카메라)
    true, -- IR 지원
    true, -- WDR 지원
    true, -- AI 감지 지원
    1, -- 최대 채널 수
    256, -- 저장 용량 (256GB)
    12, -- 전력 소비 (12W)
    -30, -- 최소 작동 온도
    60, -- 최대 작동 온도
    'IP67', -- IP 등급
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 3. DEVICES 테이블에 실제 카메라 디바이스 정보 삽입
-- =====================================================================

INSERT INTO camera.devices (
    id,
    model_id,
    partner_id,
    camera_key,
    name,
    status,
    location_label,
    latitude,
    longitude,
    install_height_m,
    orientation_deg,
    credential_username,
    credential_password,
    meta,
    tags,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.models WHERE model_code = 'IPC-HDBW4841R-ZAS' AND vendor = 'Dahua' LIMIT 1), -- 모델 ID 참조
    'a7c16007-aa58-4038-b23e-b9d6580b092a', -- 파트너 ID (Default Partner)
    'DH-IPC-HDBW4841R-ZAS-001', -- 카메라 키 (시리얼 번호)
    'Main Entrance Camera', -- 카메라 이름
    'active', -- 상태
    'Main Entrance', -- 위치 라벨
    37.5665, -- 위도 (서울시청 기준)
    126.9780, -- 경도 (서울시청 기준)
    2.8, -- 설치 높이 (미터)
    0, -- 방향 (도)
    'admin', -- 인증 사용자명
    'admin123', -- 인증 비밀번호
    '{"ip": "192.168.1.100", "port": 80, "mac": "00:11:22:33:44:55", "firmware": "V2.800.0000000.28.R.20201215"}', -- 메타데이터
    ARRAY['indoor', 'dome', '4mp', 'ir'], -- 태그
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 4. FIRMWARES 테이블에 펌웨어 정보 삽입
-- =====================================================================

INSERT INTO camera.firmwares (
    id,
    model_id,
    version,
    release_date,
    download_url,
    checksum_md5,
    checksum_sha256,
    file_size_bytes,
    build_number,
    is_latest,
    is_stable,
    release_notes,
    compatibility_matrix,
    installation_instructions,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.models WHERE model_code = 'IPC-HDBW4841R-ZAS' AND vendor = 'Dahua' LIMIT 1), -- 모델 ID 참조
    'V2.800.0000000.28.R.20201215', -- 펌웨어 버전
    '2020-12-15', -- 릴리스 날짜
    'https://www.dahuasecurity.com/downloads/firmware/IPC-HDBW4841R-ZAS_V2.800.0000000.28.R.20201215.zip', -- 다운로드 URL
    'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6', -- MD5 체크섬
    'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6', -- SHA256 체크섬
    52428800, -- 파일 크기 (50MB)
    '28', -- 빌드 번호
    true, -- 최신 버전 여부
    true, -- 안정 버전 여부
    'Bug fixes and performance improvements', -- 릴리스 노트
    '{"compatible_models": ["IPC-HDBW4841R-ZAS"], "min_version": "V2.700.0000000.0.R"}', -- 호환성 매트릭스
    '1. Download firmware file\n2. Access camera web interface\n3. Go to System > Maintenance > Upgrade\n4. Upload firmware file\n5. Wait for completion', -- 설치 지침
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 5. NETWORK_INTERFACES 테이블에 네트워크 인터페이스 정보 삽입
-- =====================================================================

INSERT INTO camera.network_interfaces (
    id,
    device_id,
    interface_name,
    interface_type,
    ip_address,
    subnet_mask,
    gateway,
    mac_address,
    is_primary,
    is_active,
    bandwidth_mbps,
    signal_strength,
    connection_quality,
    last_seen_at,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'eth0', -- 인터페이스 이름
    'ethernet', -- 인터페이스 타입
    '192.168.1.100', -- IP 주소
    '255.255.255.0', -- 서브넷 마스크
    '192.168.1.1', -- 게이트웨이
    '00:11:22:33:44:55', -- MAC 주소
    true, -- 기본 인터페이스
    true, -- 활성 상태
    100, -- 대역폭 (Mbps)
    100, -- 신호 강도 (%)
    'excellent', -- 연결 품질
    NOW(), -- 마지막 확인 시간
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 6. STREAM_PROFILES 테이블에 스트림 프로필 정보 삽입
-- =====================================================================

INSERT INTO camera.stream_profiles (
    id,
    device_id,
    profile_name,
    stream_role,
    resolution_width,
    resolution_height,
    frame_rate,
    bitrate_kbps,
    codec,
    quality_level,
    stream_url,
    rtsp_path,
    username,
    password,
    authentication_required,
    is_default,
    is_enabled,
    created_at,
    updated_at
) VALUES 
(
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'Main Stream', -- 프로필 이름
    'main', -- 스트림 역할
    2688, -- 해상도 너비 (4MP)
    1520, -- 해상도 높이 (4MP)
    25, -- 프레임레이트
    8192, -- 비트레이트 (8Mbps)
    'H.265', -- 코덱
    'high', -- 품질 레벨
    'rtsp://192.168.1.100:554/cam/realmonitor?channel=1&subtype=0', -- 스트림 URL
    '/cam/realmonitor?channel=1&subtype=0', -- RTSP 경로
    'admin', -- 사용자명
    'admin123', -- 비밀번호
    true, -- 인증 필요
    true, -- 기본 프로필
    true, -- 활성 상태
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
),
(
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'Sub Stream', -- 프로필 이름
    'sub1', -- 스트림 역할
    640, -- 해상도 너비 (VGA)
    480, -- 해상도 높이 (VGA)
    15, -- 프레임레이트
    1024, -- 비트레이트 (1Mbps)
    'H.264', -- 코덱
    'medium', -- 품질 레벨
    'rtsp://192.168.1.100:554/cam/realmonitor?channel=1&subtype=1', -- 스트림 URL
    '/cam/realmonitor?channel=1&subtype=1', -- RTSP 경로
    'admin', -- 사용자명
    'admin123', -- 비밀번호
    true, -- 인증 필요
    false, -- 기본 프로필
    true, -- 활성 상태
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 7. PUBLISH_TARGETS 테이블에 퍼블리시 타겟 정보 삽입
-- =====================================================================

INSERT INTO camera.publish_targets (
    id,
    device_id,
    target_name,
    protocol,
    server_url,
    port,
    path,
    stream_key,
    username,
    password,
    is_primary,
    is_enabled,
    connection_status,
    timeout_seconds,
    retry_count,
    last_connected_at,
    created_at,
    updated_at
) VALUES 
(
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'RTSP Main Stream', -- 타겟 이름
    'rtsp', -- 프로토콜
    '192.168.1.100', -- 서버 URL
    554, -- 포트
    '/cam/realmonitor?channel=1&subtype=0', -- 경로
    'main_stream', -- 스트림 키
    'admin', -- 사용자명
    'admin123', -- 비밀번호
    true, -- 기본 타겟
    true, -- 활성 상태
    'connected', -- 연결 상태
    30, -- 타임아웃 (초)
    0, -- 재시도 횟수
    NOW(), -- 마지막 연결 시간
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
),
(
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'RTSP Sub Stream', -- 타겟 이름
    'rtsp', -- 프로토콜
    '192.168.1.100', -- 서버 URL
    554, -- 포트
    '/cam/realmonitor?channel=1&subtype=1', -- 경로
    'sub_stream', -- 스트림 키
    'admin', -- 사용자명
    'admin123', -- 비밀번호
    false, -- 기본 타겟
    true, -- 활성 상태
    'connected', -- 연결 상태
    30, -- 타임아웃 (초)
    0, -- 재시도 횟수
    NOW(), -- 마지막 연결 시간
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 8. HEALTH_CHECKS 테이블에 헬스 체크 정보 삽입
-- =====================================================================

INSERT INTO monitoring.health_checks (
    id,
    device_id,
    check_type,
    status,
    value,
    unit,
    threshold_warning,
    threshold_critical,
    message,
    details,
    is_enabled,
    checked_at,
    next_check_at,
    created_at,
    updated_at
) VALUES 
(
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'reachability', -- 체크 타입
    'ok', -- 상태
    5, -- 값 (응답 시간)
    'ms', -- 단위
    100, -- 경고 임계값
    500, -- 위험 임계값
    'Ping successful', -- 메시지
    '{"packets_sent": 4, "packets_received": 4, "packet_loss": 0}', -- 세부 정보
    true, -- 활성 상태
    NOW(), -- 체크 시간
    NOW() + INTERVAL '5 minutes', -- 다음 체크 시간
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
),
(
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'reachability', -- 체크 타입
    'ok', -- 상태
    15, -- 값 (응답 시간)
    'ms', -- 단위
    1000, -- 경고 임계값
    5000, -- 위험 임계값
    'HTTP response successful', -- 메시지
    '{"status_code": 200, "response_size": 1024}', -- 세부 정보
    true, -- 활성 상태
    NOW(), -- 체크 시간
    NOW() + INTERVAL '5 minutes', -- 다음 체크 시간
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
),
(
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'stream_quality', -- 체크 타입
    'ok', -- 상태
    25, -- 값 (응답 시간)
    'ms', -- 단위
    2000, -- 경고 임계값
    10000, -- 위험 임계값
    'RTSP stream accessible', -- 메시지
    '{"stream_url": "rtsp://192.168.1.100:554/cam/realmonitor?channel=1&subtype=0"}', -- 세부 정보
    true, -- 활성 상태
    NOW(), -- 체크 시간
    NOW() + INTERVAL '5 minutes', -- 다음 체크 시간
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 9. DEVICE_STATUS_HISTORY 테이블에 디바이스 상태 히스토리 삽입
-- =====================================================================

INSERT INTO monitoring.device_status_history (
    id,
    device_id,
    status,
    previous_status,
    changed_at,
    reason,
    created_at
) VALUES (
    gen_random_uuid(), -- UUID 자동 생성
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 디바이스 ID 참조
    'active', -- 현재 상태
    'inactive', -- 이전 상태
    NOW(), -- 변경 시간
    'Device initialized and connected', -- 변경 사유
    NOW() -- 생성 시간
);

-- =====================================================================
-- 10. AUDIT_LOGS 테이블에 감사 로그 삽입
-- =====================================================================

INSERT INTO audit.audit_logs (
    id,
    entity_type,
    entity_id,
    action,
    user_id,
    user_name,
    ip_address,
    user_agent,
    old_values,
    new_values,
    message,
    severity,
    metadata,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- UUID 자동 생성
    'device', -- 엔티티 타입
    (SELECT id FROM camera.devices WHERE camera_key = 'DH-IPC-HDBW4841R-ZAS-001' LIMIT 1), -- 엔티티 ID
    'create', -- 액션
    NULL, -- 사용자 ID (시스템 생성)
    'System', -- 사용자명
    '192.168.1.1', -- IP 주소
    'SoloLite System', -- 사용자 에이전트
    NULL, -- 이전 값
    '{"camera_key": "DH-IPC-HDBW4841R-ZAS-001", "model": "IPC-HDBW4841R-ZAS", "status": "active"}', -- 새 값
    'Camera device created successfully', -- 메시지
    'info', -- 심각도
    '{"source": "initial_setup", "version": "1.0"}', -- 메타데이터
    NOW(), -- 생성 시간
    NOW() -- 업데이트 시간
);

-- =====================================================================
-- 완료 메시지
-- =====================================================================

-- DH-IPC-HDBW4841R-ZAS 카메라 정보가 성공적으로 삽입되었습니다.
-- 삽입된 테이블:
-- - camera.models (모델 정보)
-- - camera.model_capabilities (모델 기능)
-- - camera.devices (디바이스 정보)
-- - camera.firmwares (펌웨어 정보)
-- - camera.network_interfaces (네트워크 인터페이스)
-- - camera.stream_profiles (스트림 프로필)
-- - camera.publish_targets (퍼블리시 타겟)
-- - monitoring.health_checks (헬스 체크)
-- - monitoring.device_status_history (상태 히스토리)
-- - audit.audit_logs (감사 로그)