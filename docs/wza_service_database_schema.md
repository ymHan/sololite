# Wowza Service Database Schema

## 📋 개요

Wowza 서비스의 데이터베이스 스키마 명세서입니다. 이 스키마는 Wowza 서버 모니터링, 메트릭 수집, 노드 관리, 라우팅 점수 계산을 위한 테이블과 함수들을 포함합니다.

## 🗄️ 테이블 구조

### 1. wowza_node
**Wowza 서버 노드 정보 테이블**

| 컬럼명 | 데이터 타입 | 제약조건 | 기본값 | 설명 |
|--------|-------------|----------|--------|------|
| id | bigint | NOT NULL, PK | nextval() | 노드 고유 ID |
| name | text | NOT NULL | - | 노드 이름 |
| host | inet | NOT NULL | - | 노드 호스트 IP |
| api_port | integer | NOT NULL | 8087 | Wowza API 포트 |
| rtmp_port | integer | NOT NULL | 1935 | RTMP 포트 |
| hls_port_http | integer | NOT NULL | 80 | HLS HTTP 포트 |
| hls_port_https | integer | NOT NULL | 443 | HLS HTTPS 포트 |
| enabled | boolean | NOT NULL | true | 노드 활성화 상태 |
| vlan | integer | NOT NULL | - | VLAN ID |
| weight_bias | integer | NOT NULL | 0 | 가중치 편향값 |
| created_at | timestamp with time zone | NOT NULL | now() | 생성 시간 |
| updated_at | timestamp with time zone | NOT NULL | now() | 수정 시간 |
| last_seen | timestamp with time zone | NULL | - | 마지막 확인 시간 |
| drain_mode | boolean | NOT NULL | false | 드레인 모드 여부 |
| maintenance_until | timestamp with time zone | NULL | - | 유지보수 종료 시간 |
| max_sessions | integer | NULL | - | 최대 세션 수 |
| max_egress_mbps | integer | NULL | - | 최대 송신 대역폭 |

**인덱스:**
- `idx_wowza_node_enabled` (enabled)
- `idx_wowza_node_vlan` (vlan)

---

### 2. wowza_metric
**Wowza 서버 메트릭 히스토리 테이블**

| 컬럼명 | 데이터 타입 | 제약조건 | 기본값 | 설명 |
|--------|-------------|----------|--------|------|
| id | bigint | NOT NULL, PK | nextval() | 메트릭 고유 ID |
| node_id | bigint | NOT NULL, FK | - | 노드 ID (wowza_node.id) |
| collected_at | timestamp with time zone | NOT NULL | - | 수집 시간 |
| cpu_pct | numeric(5,2) | NULL | - | CPU 사용률 (%) |
| mem_pct | numeric(5,2) | NULL | - | 메모리 사용률 (%) |
| nic_out_mbps | numeric(10,2) | NULL | - | 네트워크 송신 대역폭 (Mbps) |
| nic_in_mbps | numeric(10,2) | NULL | - | 네트워크 수신 대역폭 (Mbps) |
| disk_iowait_pct | numeric(5,2) | NULL | - | 디스크 I/O 대기 시간 (%) |
| live_streams | integer | NULL | - | 라이브 스트림 수 |
| vod_sessions | integer | NULL | - | VOD 세션 수 |
| http_sessions | integer | NULL | - | HTTP 세션 수 |
| rtmp_sessions | integer | NULL | - | RTMP 세션 수 |
| health | text | NULL | - | 헬스 상태 (ok/degraded/down) |
| raw_json | jsonb | NULL | - | 원본 JSON 데이터 |
| disk_used_pct | numeric(5,2) | NULL | - | 디스크 사용률 (%) |
| fs_free_gb | numeric(10,2) | NULL | - | 파일시스템 여유 공간 (GB) |
| heap_used_pct | numeric(5,2) | NULL | - | JVM 힙 사용률 (%) |
| gc_pause_ms | integer | NULL | - | GC 일시정지 시간 (ms) |
| jvm_uptime_sec | bigint | NULL | - | JVM 가동 시간 (초) |
| hls_segment_latency_ms | integer | NULL | - | HLS 세그먼트 지연 시간 (ms) |

**인덱스:**
- `idx_wowza_metric_node_time` (node_id, collected_at DESC)
- `idx_wowza_metric_health_bad` (health) WHERE health != 'ok'
- `idx_wowza_metric_rawjson` (raw_json) USING GIN

---

### 3. wowza_metric_latest
**Wowza 서버 최신 메트릭 테이블**

| 컬럼명 | 데이터 타입 | 제약조건 | 기본값 | 설명 |
|--------|-------------|----------|--------|------|
| node_id | bigint | NOT NULL, PK | - | 노드 ID (wowza_node.id) |
| collected_at | timestamp with time zone | NOT NULL | - | 수집 시간 |
| cpu_pct | numeric(5,2) | NULL | - | CPU 사용률 (%) |
| mem_pct | numeric(5,2) | NULL | - | 메모리 사용률 (%) |
| nic_out_mbps | numeric(10,2) | NULL | - | 네트워크 송신 대역폭 (Mbps) |
| nic_in_mbps | numeric(10,2) | NULL | - | 네트워크 수신 대역폭 (Mbps) |
| disk_iowait_pct | numeric(5,2) | NULL | - | 디스크 I/O 대기 시간 (%) |
| live_streams | integer | NULL | - | 라이브 스트림 수 |
| vod_sessions | integer | NULL | - | VOD 세션 수 |
| http_sessions | integer | NULL | - | HTTP 세션 수 |
| rtmp_sessions | integer | NULL | - | RTMP 세션 수 |
| health | text | NULL | - | 헬스 상태 (ok/degraded/down) |
| router_score | numeric(8,3) | NULL | - | 라우터 점수 (낮을수록 우선순위 높음) |
| updated_at | timestamp with time zone | NOT NULL | now() | 업데이트 시간 |
| disk_used_pct | numeric(5,2) | NULL | - | 디스크 사용률 (%) |
| fs_free_gb | numeric(10,2) | NULL | - | 파일시스템 여유 공간 (GB) |
| heap_used_pct | numeric(5,2) | NULL | - | JVM 힙 사용률 (%) |
| gc_pause_ms | integer | NULL | - | GC 일시정지 시간 (ms) |
| jvm_uptime_sec | bigint | NULL | - | JVM 가동 시간 (초) |
| hls_segment_latency_ms | integer | NULL | - | HLS 세그먼트 지연 시간 (ms) |

**인덱스:**
- `idx_wml_collected_at` (collected_at DESC)
- `idx_wml_router_score` (router_score, collected_at DESC)

---

### 4. wowza_app_metric
**Wowza 앱별 메트릭 히스토리 테이블**

| 컬럼명 | 데이터 타입 | 제약조건 | 기본값 | 설명 |
|--------|-------------|----------|--------|------|
| node_id | bigint | NOT NULL, PK | - | 노드 ID (wowza_node.id) |
| app_name | text | NOT NULL, PK | - | 앱 이름 (예: live, vod) |
| collected_at | timestamp with time zone | NOT NULL | - | 수집 시간 |
| live_streams | integer | NULL | - | 라이브 스트림 수 |
| hls_sessions | integer | NULL | - | HLS 세션 수 |
| rtmp_sessions | integer | NULL | - | RTMP 세션 수 |
| dvr_backlog_sec | integer | NULL | - | DVR 백로그 시간 (초) |
| egress_mbps | numeric(10,2) | NULL | - | 송신 대역폭 (Mbps) |
| errors_5m | integer | NULL | - | 5분간 에러 수 |

---

### 5. wowza_app_metric_latest
**Wowza 앱별 최신 메트릭 테이블**

| 컬럼명 | 데이터 타입 | 제약조건 | 기본값 | 설명 |
|--------|-------------|----------|--------|------|
| node_id | bigint | NOT NULL, PK | - | 노드 ID (wowza_node.id) |
| app_name | text | NOT NULL, PK | - | 앱 이름 (예: live, vod) |
| collected_at | timestamp with time zone | NOT NULL | - | 수집 시간 |
| live_streams | integer | NULL | - | 라이브 스트림 수 |
| hls_sessions | integer | NULL | - | HLS 세션 수 |
| rtmp_sessions | integer | NULL | - | RTMP 세션 수 |
| dvr_backlog_sec | integer | NULL | - | DVR 백로그 시간 (초) |
| egress_mbps | numeric(10,2) | NULL | - | 송신 대역폭 (Mbps) |
| errors_5m | integer | NULL | - | 5분간 에러 수 |

**인덱스:**
- `idx_waml_node_app` (node_id, app_name)

---

### 6. wowza_node_partner_acl
**노드-파트너 접근 제어 테이블**

| 컬럼명 | 데이터 타입 | 제약조건 | 기본값 | 설명 |
|--------|-------------|----------|--------|------|
| node_id | bigint | NOT NULL, PK | - | 노드 ID (wowza_node.id) |
| partner_id | uuid | NOT NULL, PK | - | 파트너 ID |
| allowed | boolean | NOT NULL | true | 접근 허용 여부 |

---

## 🔧 함수 및 트리거

### 1. fn_upsert_wowza_metric_latest()
**메트릭 최신 테이블 자동 업데이트 함수**

- **트리거**: `trg_upsert_wowza_metric_latest`
- **동작**: `wowza_metric` 테이블에 INSERT 시 자동으로 `wowza_metric_latest` 테이블 업데이트
- **로직**: UPSERT 방식으로 최신 메트릭 데이터 유지

### 2. fn_upsert_wowza_app_metric_latest()
**앱 메트릭 최신 테이블 자동 업데이트 함수**

- **트리거**: `trg_upsert_wowza_app_metric_latest`
- **동작**: `wowza_app_metric` 테이블에 INSERT 시 자동으로 `wowza_app_metric_latest` 테이블 업데이트
- **로직**: UPSERT 방식으로 최신 앱 메트릭 데이터 유지

### 3. recalculate_router_scores()
**라우터 점수 재계산 함수**

**점수 계산 공식:**
```sql
router_score = 
  CASE
    WHEN n.drain_mode OR NOT n.enabled THEN 1e9  -- 드레인 모드이거나 비활성화된 경우 최악 점수
    ELSE (
      COALESCE(ml.cpu_pct,0) * 0.25 +                    -- CPU 사용률 25%
      COALESCE(ml.mem_pct,0) * 0.20 +                    -- 메모리 사용률 20%
      LEAST(COALESCE(ml.nic_out_mbps,0)/10.0, 30) * 0.20 + -- 네트워크 송신 20% (최대 30점)
      COALESCE(ml.live_streams,0) * 0.15 +               -- 라이브 스트림 수 15%
      (COALESCE(ml.http_sessions,0) + COALESCE(ml.rtmp_sessions,0)) * 0.15 + -- 세션 수 15%
      COALESCE(ml.disk_iowait_pct,0) * 0.05              -- 디스크 I/O 대기 5%
    ) + n.weight_bias                                     -- 노드별 가중치 편향
  END
```

**점수 해석:**
- **낮은 점수**: 우선순위 높음 (부하 적음)
- **높은 점수**: 우선순위 낮음 (부하 많음)
- **1e9**: 사용 불가능한 노드

---

## 📊 데이터 흐름

### 1. 메트릭 수집 흐름
```
Wowza Server → API Collector → wowza_metric (INSERT)
                                    ↓ (트리거)
                              wowza_metric_latest (UPSERT)
                                    ↓ (스케줄러)
                              recalculate_router_scores()
```

### 2. 앱 메트릭 수집 흐름
```
Wowza Server → API Collector → wowza_app_metric (INSERT)
                                    ↓ (트리거)
                              wowza_app_metric_latest (UPSERT)
```

### 3. 노드 선택 흐름
```
Media Router → wowza_metric_latest 조회 → router_score 기준 정렬 → 최적 노드 선택
```

---

## 🎯 주요 특징

### 1. 자동화된 데이터 관리
- **트리거 기반**: 메트릭 삽입 시 자동으로 최신 테이블 업데이트
- **UPSERT 방식**: 중복 데이터 방지 및 성능 최적화

### 2. 고급 메트릭 수집
- **시스템 메트릭**: CPU, 메모리, 디스크, 네트워크
- **애플리케이션 메트릭**: 스트림 수, 세션 수, 에러 수
- **JVM 메트릭**: 힙 사용률, GC 일시정지, 가동 시간
- **스트리밍 메트릭**: HLS 지연 시간, DVR 백로그

### 3. 지능형 라우팅
- **다중 요소 점수**: CPU, 메모리, 네트워크, 세션 수 등을 종합 고려
- **가중치 시스템**: 각 메트릭별 중요도 차등 반영
- **노드 관리**: 드레인 모드, 유지보수, 최대 세션/대역폭 제한

### 4. 파트너별 접근 제어
- **ACL 시스템**: 파트너별 노드 접근 권한 관리
- **유연한 설정**: 노드별, 파트너별 세밀한 제어 가능

### 5. 성능 최적화
- **인덱스 전략**: 조회 패턴에 맞는 복합 인덱스
- **GIN 인덱스**: JSON 데이터 효율적 검색
- **부분 인덱스**: 비정상 상태 메트릭만 별도 인덱스

---

## 🔍 사용 예시

### 1. 최적 노드 조회
```sql
SELECT n.id, n.name, n.host, ml.router_score, ml.live_streams
FROM wowza_node n
JOIN wowza_metric_latest ml ON ml.node_id = n.id
WHERE n.enabled = true 
  AND n.drain_mode = false
  AND ml.collected_at >= now() - interval '30 seconds'
ORDER BY ml.router_score ASC
LIMIT 1;
```

### 2. 노드 상태 모니터링
```sql
SELECT n.name, ml.health, ml.cpu_pct, ml.mem_pct, ml.live_streams
FROM wowza_node n
JOIN wowza_metric_latest ml ON ml.node_id = n.id
WHERE ml.health != 'ok'
ORDER BY ml.collected_at DESC;
```

### 3. 메트릭 트렌드 분석
```sql
SELECT DATE_TRUNC('hour', collected_at) as hour,
       AVG(cpu_pct) as avg_cpu,
       AVG(mem_pct) as avg_mem,
       MAX(live_streams) as max_streams
FROM wowza_metric
WHERE collected_at >= now() - interval '24 hours'
GROUP BY hour
ORDER BY hour;
```

---

## 📝 주의사항

1. **데이터 보존 정책**: `wowza_metric` 테이블은 히스토리 데이터이므로 주기적 정리 필요
2. **트리거 의존성**: 메트릭 수집 시 트리거가 정상 동작하는지 확인 필요
3. **인덱스 유지보수**: 대용량 데이터 시 인덱스 성능 모니터링 필요
4. **점수 계산 주기**: `recalculate_router_scores()` 함수의 적절한 실행 주기 설정 필요

---

*이 문서는 `wza_service.sql` 파일을 기반으로 작성되었습니다.*
*최종 업데이트: 2025-09-16*
