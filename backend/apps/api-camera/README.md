# API Camera Service 📹

Solo Lite의 **엔터프라이즈급 카메라 관리 서비스**입니다. 카메라 모델, 디바이스, 네트워크 인터페이스, 스트림 프로필, 퍼블리시 타겟, 펌웨어, 헬스 체크 및 감사 로그를 통합 관리합니다.

## 🚀 주요 기능

### 📱 **디바이스 관리**
- **대량 등록**: Bulk 디바이스 등록 및 관리
- **실시간 상태**: 디바이스 온라인/오프라인 상태 추적
- **펌웨어 관리**: 자동 펌웨어 업데이트 및 호환성 검사
- **위치 기반 관리**: 건물/층별 디바이스 그룹핑
- **태그 시스템**: 유연한 디바이스 분류 및 검색

### 🎥 **스트림 관리**
- **멀티 프로필**: Main/Sub 스트림 프로필 동시 지원
- **동적 설정**: 실시간 스트림 프로필 변경
- **코덱 지원**: H.264, H.265 등 다양한 코덱
- **품질 제어**: 해상도, 프레임레이트, 비트레이트 최적화
- **퍼블리시 타겟**: RTMP, RTSP 등 다양한 전송 프로토콜

### 🌐 **네트워크 관리**
- **다중 인터페이스**: Primary/Secondary 네트워크 설정
- **IP 관리**: 고정 IP, DHCP 지원
- **보안 설정**: VLAN, 방화벽 규칙 적용
- **대역폭 모니터링**: 네트워크 사용량 추적

### 🔧 **시스템 관리**
- **헬스 체크**: 실시간 디바이스 상태 모니터링
- **성능 분석**: 응답시간, 가용성 통계
- **알림 시스템**: 장애 발생 시 즉시 알림
- **자동 복구**: 네트워크 재연결, 재시작 등

### 📊 **분석 및 보고**
- **대시보드**: 실시간 모니터링 대시보드
- **통계 분석**: 디바이스별, 모델별 성능 통계
- **사용 패턴**: 스트림 사용량, 피크 시간 분석
- **보고서 생성**: 정기적 성능 보고서

## 🏗️ 아키텍처

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   API Gateway   │    │  Media Router   │    │  Admin Panel    │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          │ gRPC                 │ gRPC                 │ gRPC
          ▼                      ▼                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Camera Service                               │
├─────────────────┬─────────────────┬─────────────────────────────┤
│   Controllers   │    Services     │        Entities             │
│                 │                 │                             │
│ • CameraCtrl    │ • ModelSvc      │ • ModelEntity               │
│                 │ • DeviceSvc     │ • DeviceEntity              │
│                 │ • NetworkSvc    │ • NetworkInterfaceEntity    │
│                 │ • StreamSvc     │ • StreamProfileEntity       │
│                 │ • PublishSvc    │ • PublishTargetEntity       │
│                 │ • FirmwareSvc   │ • FirmwareEntity            │
│                 │ • HealthSvc     │ • HealthCheckEntity         │
│                 │ • AuditSvc      │ • AuditLogEntity            │
└─────────────────┴─────────────────┴─────────────────────────────┘
          │
          │ TypeORM
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    PostgreSQL Database                          │
│                                                                 │
│ • models                    • stream_profiles                  │
│ • devices                   • publish_targets                   │
│ • network_interfaces        • firmwares                        │
│ • health_checks             • audit_logs                       │
│ • device_status_history     • model_capabilities               │
└─────────────────────────────────────────────────────────────────┘
```

## 🚀 시작하기

### 환경 설정

```bash
# 환경 변수 설정
cp env.example .env

# .env 파일 편집
DATABASE_URL=postgres://user:pass@localhost:5432/camera_db
GRPC_URL=0.0.0.0:50051
NODE_ENV=development
```

### 설치 및 실행

```bash
# 의존성 설치
pnpm install

# 데이터베이스 마이그레이션
pnpm migration:run

# 개발 모드 실행
pnpm start:dev

# 프로덕션 빌드
pnpm build
pnpm start:prod
```

## 📡 gRPC API

### 서비스 정의

```protobuf
service CameraService {
  // 모델 CRUD
  rpc CreateModel (CreateModelRequest) returns (ModelEntity);
  rpc GetModel (GetModelRequest) returns (ModelEntity);
  rpc ListModels (ListModelsRequest) returns (ListModelsResponse);
  rpc UpdateModel (UpdateModelRequest) returns (ModelEntity);
  rpc DeleteModel (DeleteModelRequest) returns (google.protobuf.Empty);

  // 장치 CRUD
  rpc CreateDevice (CreateDeviceRequest) returns (DeviceEntity);
  rpc GetDevice (GetDeviceRequest) returns (DeviceEntity);
  rpc ListDevices (ListDevicesRequest) returns (ListDevicesResponse);
  rpc UpdateDevice (UpdateDeviceRequest) returns (DeviceEntity);
  rpc DeleteDevice (DeleteDeviceRequest) returns (google.protobuf.Empty);

  // 네트워크 인터페이스 CRUD
  rpc CreateNetworkInterface (CreateNetworkInterfaceRequest) returns (NetworkInterfaceEntity);
  rpc GetNetworkInterface (GetNetworkInterfaceRequest) returns (NetworkInterfaceEntity);
  rpc ListNetworkInterfaces (ListNetworkInterfacesRequest) returns (ListNetworkInterfacesResponse);
  rpc UpdateNetworkInterface (UpdateNetworkInterfaceRequest) returns (NetworkInterfaceEntity);
  rpc DeleteNetworkInterface (DeleteNetworkInterfaceRequest) returns (google.protobuf.Empty);

  // 스트림 프로필 CRUD
  rpc CreateStreamProfile (CreateStreamProfileRequest) returns (StreamProfileEntity);
  rpc GetStreamProfile (GetStreamProfileRequest) returns (StreamProfileEntity);
  rpc ListStreamProfiles (ListStreamProfilesRequest) returns (ListStreamProfilesResponse);
  rpc UpdateStreamProfile (UpdateStreamProfileRequest) returns (StreamProfileEntity);
  rpc DeleteStreamProfile (DeleteStreamProfileRequest) returns (google.protobuf.Empty);

  // 퍼블리시 타깃 CRUD
  rpc CreatePublishTarget (CreatePublishTargetRequest) returns (PublishTargetEntity);
  rpc GetPublishTarget (GetPublishTargetRequest) returns (PublishTargetEntity);
  rpc ListPublishTargets (ListPublishTargetsRequest) returns (ListPublishTargetsResponse);
  rpc UpdatePublishTarget (UpdatePublishTargetRequest) returns (PublishTargetEntity);
  rpc DeletePublishTarget (DeletePublishTargetRequest) returns (google.protobuf.Empty);

  // 펌웨어 CRUD
  rpc CreateFirmware (CreateFirmwareRequest) returns (FirmwareEntity);
  rpc GetFirmware (GetFirmwareRequest) returns (FirmwareEntity);
  rpc ListFirmwares (ListFirmwaresRequest) returns (ListFirmwaresResponse);
  rpc UpdateFirmware (UpdateFirmwareRequest) returns (FirmwareEntity);
  rpc DeleteFirmware (DeleteFirmwareRequest) returns (google.protobuf.Empty);

  // 헬스체크 CRUD
  rpc CreateHealthCheck (CreateHealthCheckRequest) returns (HealthCheckEntity);
  rpc GetHealthCheck (GetHealthCheckRequest) returns (HealthCheckEntity);
  rpc ListHealthChecks (ListHealthChecksRequest) returns (ListHealthChecksResponse);
  rpc UpdateHealthCheck (UpdateHealthCheckRequest) returns (HealthCheckEntity);
  rpc DeleteHealthCheck (DeleteHealthCheckRequest) returns (google.protobuf.Empty);

  // 감사 로그 조회
  rpc GetCameraAuditLog (GetCameraAuditLogRequest) returns (CameraAuditLogEntry);
  rpc ListCameraAuditLogs (ListCameraAuditLogsRequest) returns (ListCameraAuditLogsResponse);
}
```

### 사용 예시

```typescript
// gRPC 클라이언트 예시
import { ClientGrpc } from '@nestjs/microservices';

@Injectable()
export class CameraClient {
  private cameraService: any;

  constructor(@Inject('CAMERA_PACKAGE') private client: ClientGrpc) {}

  onModuleInit() {
    this.cameraService = this.client.getService('CameraService');
  }

  async createDevice(deviceData: any) {
    return this.cameraService.createDevice(deviceData).toPromise();
  }

  async getDevicesByPartner(partnerId: string) {
    return this.cameraService.listDevices({ partner_id: partnerId }).toPromise();
  }
}
```

## 🗄️ 데이터베이스 스키마

Camera Service는 `camera_service.sql`에 정의된 PostgreSQL 스키마를 사용합니다.

### 주요 테이블

- **models**: 카메라 모델 카탈로그
- **devices**: 파트너별 카메라 장치 인벤토리
- **network_interfaces**: 장치별 네트워크 인터페이스 설정
- **stream_profiles**: 메인/서브 스트림 프로필 설정
- **publish_targets**: 인제스트 목적지 설정
- **firmwares**: 펌웨어 설치 이력
- **health_checks**: 장치 헬스체크 기록
- **audit_logs**: 감사 로그

## 📡 API 엔드포인트

### 📱 **디바이스 관리**
| 메서드 | 설명 | 기능 |
|--------|------|------|
| `CreateDevice` | 디바이스 생성 | 새로운 카메라 디바이스 등록 |
| `GetDevice` | 디바이스 조회 | 특정 디바이스 정보 조회 |
| `ListDevices` | 디바이스 목록 | 필터링된 디바이스 목록 조회 |
| `UpdateDevice` | 디바이스 수정 | 디바이스 정보 업데이트 |
| `DeleteDevice` | 디바이스 삭제 | Soft Delete 방식 |
| `BulkCreateDevices` | 대량 디바이스 생성 | 여러 디바이스 동시 등록 |
| `SearchDevices` | 디바이스 검색 | 고급 검색 및 필터링 |
| `GetDeviceStatus` | 디바이스 상태 조회 | 통합 상태 정보 |
| `ValidateDeviceConfiguration` | 설정 검증 | 디바이스 설정 유효성 검사 |

### 🎥 **스트림 프로필 관리**
| 메서드 | 설명 | 기능 |
|--------|------|------|
| `CreateStreamProfile` | 스트림 프로필 생성 | 새로운 스트림 설정 |
| `GetStreamProfile` | 스트림 프로필 조회 | 특정 프로필 정보 |
| `ListStreamProfiles` | 스트림 프로필 목록 | 디바이스별 프로필 목록 |
| `UpdateStreamProfile` | 스트림 프로필 수정 | 프로필 설정 변경 |
| `DeleteStreamProfile` | 스트림 프로필 삭제 | 프로필 제거 |
| `ConfigureStreamProfile` | 스트림 프로필 설정 | 동적 프로필 구성 |

### 🌐 **네트워크 인터페이스 관리**
| 메서드 | 설명 | 기능 |
|--------|------|------|
| `CreateNetworkInterface` | 네트워크 인터페이스 생성 | NIC 설정 추가 |
| `GetNetworkInterface` | 네트워크 인터페이스 조회 | NIC 정보 조회 |
| `ListNetworkInterfaces` | 네트워크 인터페이스 목록 | 디바이스별 NIC 목록 |
| `UpdateNetworkInterface` | 네트워크 인터페이스 수정 | NIC 설정 변경 |
| `DeleteNetworkInterface` | 네트워크 인터페이스 삭제 | NIC 제거 |

### 📊 **통계 및 분석**
| 메서드 | 설명 | 기능 |
|--------|------|------|
| `GetDeviceStatistics` | 디바이스 통계 | 모델별, 상태별 통계 |
| `GetDeviceDashboard` | 디바이스 대시보드 | 실시간 모니터링 데이터 |
| `UpdateDeviceFirmware` | 펌웨어 업데이트 | 펌웨어 호환성 검사 및 업데이트 |

## 🚀 사용 예제

### **1. 디바이스 등록 및 설정**
```typescript
// 1. 디바이스 생성
const device = await cameraService.createDevice({
  model_code: 'CAM-HD-1080P',
  serial_number: 'SN123456789',
  partner_id: 'partner-001',
  location: 'Building A, Floor 1, Room 101',
  tags: ['entrance', 'high-traffic'],
});

// 2. 네트워크 인터페이스 설정
const networkInterface = await cameraService.createNetworkInterface({
  device_id: device.id,
  name: 'eth0',
  type: 'ethernet',
  ip_address: '192.168.1.100',
  subnet_mask: '255.255.255.0',
  gateway: '192.168.1.1',
  is_primary: true,
});

// 3. 스트림 프로필 설정
const mainProfile = await cameraService.createStreamProfile({
  device_id: device.id,
  role: 'main',
  resolution: '1920x1080',
  frame_rate: 30,
  bitrate: 4000,
  codec: 'H.264',
  quality: 'high',
});
```

### **2. 대량 디바이스 등록**
```typescript
const bulkResult = await cameraService.bulkCreateDevices({
  devices: [
    { model_code: 'CAM-HD-1080P', serial_number: 'SN001', partner_id: 'partner-001' },
    { model_code: 'CAM-HD-1080P', serial_number: 'SN002', partner_id: 'partner-001' },
    // ... 더 많은 디바이스들
  ],
});

console.log(`성공: ${bulkResult.success_count}개, 실패: ${bulkResult.error_count}개`);
```

### **3. 디바이스 상태 모니터링**
```typescript
// 디바이스 상태 조회
const deviceStatus = await cameraService.getDeviceStatus({
  device_id: 'device-123',
});

console.log('디바이스 상태:', deviceStatus.status);
console.log('네트워크 인터페이스:', deviceStatus.network_interfaces);
console.log('스트림 프로필:', deviceStatus.stream_profiles);

// 통계 정보 조회
const statistics = await cameraService.getDeviceStatistics({
  partner_id: 'partner-001',
});

console.log('총 디바이스:', statistics.statistics.total_devices);
console.log('온라인 디바이스:', statistics.statistics.active_devices);
```

자세한 스키마 정보는 `docs/database-architecture.md`를 참조하세요.

## 🔧 개발 가이드

### 새로운 기능 추가

1. **Entity 추가**: `libs/entities/camera-service/`에 새 엔티티 정의
2. **DTO 추가**: `src/dto/`에 요청/응답 DTO 정의
3. **Service 추가**: `src/services/`에 비즈니스 로직 구현
4. **Controller 추가**: `src/controllers/`에 gRPC 메서드 구현
5. **Proto 업데이트**: `libs/proto/camera-service/camera.proto`에 서비스 정의 추가

### 테스트

```bash
# 단위 테스트
pnpm test

# 통합 테스트
pnpm test:e2e

# 커버리지 리포트
pnpm test:cov
```

### 린팅 및 포맷팅

```bash
# ESLint 검사 및 수정
pnpm lint

# Prettier 포맷팅
pnpm format
```

## 📊 모니터링

### 헬스체크

```bash
# gRPC 헬스체크 (grpcurl 사용)
grpcurl -plaintext localhost:50051 grpc.health.v1.Health/Check
```

### 로그

```bash
# 개발 환경 로그
pnpm start:dev

# 프로덕션 로그 (구조화된 JSON)
pnpm start:prod
```

## 🔒 보안

- **파트너 격리**: 파트너별 데이터 접근 제어
- **감사 로그**: 모든 변경 사항 추적
- **Soft Delete**: 데이터 보존을 위한 논리 삭제
- **입력 검증**: DTO 기반 요청 데이터 검증

## 📈 성능 최적화

- **인덱스 전략**: 조회 패턴에 맞는 복합 인덱스
- **GIN 인덱스**: JSONB 필드 효율적 검색
- **연관 관계**: 필요시에만 관계 로딩
- **페이지네이션**: 대용량 데이터 효율적 조회

## 🤝 기여하기

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 Solo Lite 플랫폼의 일부입니다.

---

*Camera Service v0.0.1 - Solo Lite Platform*
