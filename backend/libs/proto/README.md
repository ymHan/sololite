# Proto Files

이 디렉토리는 Sololite 프로젝트의 gRPC 서비스 정의를 포함합니다.

## 구조

```
libs/proto/
├── common/                    # 공통 타입 정의
│   ├── common.proto          # 기본 공통 타입
│   └── pagination.proto      # 페이지네이션 관련 타입
├── basic-service/            # Basic Service 정의
│   └── basic_service.proto   # Job 관리 서비스
├── auth-service/             # Auth Service 정의
├── admin-service/            # Admin Service 정의
├── camera-service/           # Camera Service 정의
├── media-service/            # Media Service 정의
├── partner-service/          # Partner Service 정의
├── queue-service/            # Queue Service 정의
└── compile.sh                # 컴파일 스크립트
```

## Basic Service Proto

`basic_service.proto`는 SQL 스키마 `sql/basic_service.sql`을 기반으로 생성되었습니다.

### 주요 메시지 타입

#### ENUM
- **JobType**: `recording`, `clip`, `thumbnail`, `transcode`
- **JobStatus**: `pending`, `queued`, `running`, `succeeded`, `failed`, `canceled`
- **OverlayPolicy**: `auto`, `required`, `none`

#### 메시지
- **Job**: 작업 메인 엔티티
- **JobLog**: 작업 로그
- **JobOutput**: 작업 출력물

#### 서비스 메서드
- **Job 관리**: `CreateJob`, `GetJob`, `ListJobs`, `UpdateJobStatus`, `DeleteJob`
- **로그 관리**: `AddJobLog`
- **출력 관리**: `AddJobOutput`
- **필터링 조회**: `GetJobsByStatus`, `GetJobsByPartner`, `GetJobsByCamera`

### 사용 예시

```protobuf
// Job 생성
rpc CreateJob(CreateJobRequest) returns (CreateJobResponse);

// Job 조회
rpc GetJob(GetJobRequest) returns (GetJobResponse);

// Job 목록 조회 (페이지네이션)
rpc ListJobs(ListJobsRequest) returns (ListJobsResponse);
```

## Common Proto

`common.proto`는 모든 서비스에서 공통으로 사용하는 타입을 정의합니다.

### 공통 타입
- **CommonResponse**: 표준 응답 메시지
- **PaginationInfo**: 페이지네이션 정보
- **UUID**: UUID 타입 래퍼
- **DateRange**: 날짜 범위
- **SortOption**: 정렬 옵션
- **FilterOption**: 필터 옵션
- **SearchRequest/Response**: 검색 요청/응답
- **StatusInfo**: 상태 정보
- **HealthCheck**: 헬스 체크

## 컴파일

### TypeScript/JavaScript

```bash
# ts-proto 설치
npm install -g ts-proto

# 컴파일 실행
./compile.sh
```

### Go

```bash
# protoc-gen-go 설치
go install google.golang.org/protobuf/cmd/protoc-gen-go@latest

# 컴파일 실행
./compile.sh
```

### Java

```bash
# Maven/Gradle을 통해 grpc-java 플러그인 설치 후
./compile.sh
```

## 출력 디렉토리

컴파일된 파일들은 `libs/generated/` 디렉토리에 생성됩니다:

```
libs/generated/
├── typescript/    # TypeScript/JavaScript 코드
├── go/           # Go 코드
└── java/         # Java 코드
```

## 의존성

- **protoc**: Protocol Buffers 컴파일러
- **protoc-gen-ts_proto**: TypeScript 컴파일러
- **protoc-gen-go**: Go 컴파일러
- **protoc-gen-grpc-java**: Java gRPC 컴파일러

## 참고 사항

1. **SQL 스키마 기반**: 모든 proto 파일은 실제 데이터베이스 스키마를 기반으로 생성됩니다.
2. **공통 타입 사용**: 중복을 피하기 위해 공통 타입을 적극 활용합니다.
3. **일관된 네이밍**: 모든 서비스에서 일관된 네이밍 컨벤션을 따릅니다.
4. **gRPC 표준**: gRPC 표준을 준수하여 다양한 언어에서 사용할 수 있습니다.
