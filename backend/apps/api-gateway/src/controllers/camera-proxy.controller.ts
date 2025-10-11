import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { GatewayService } from '../services/gateway.service';

/* eslint-disable @typescript-eslint/no-explicit-any */
@Controller('api/v1/camera')
export class CameraProxyController {
  constructor(private readonly gatewayService: GatewayService) {}

  // Health Check
  @Get('health')
  @ApiTags('Camera - 헬스체크')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '카메라 서비스 헬스 체크',
    description: `카메라 서비스의 상태를 확인합니다.
    
서비스 상태, 데이터베이스 연결, 실행 시간 등을 확인할 수 있습니다.
이 API는 모니터링 시스템에서 주기적으로 호출하여 서비스 가용성을 체크합니다.`,
  })
  @ApiResponse({
    status: 200,
    description: '서비스 정상 작동 중',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true, description: '요청 성공 여부' },
        message: {
          type: 'string',
          example: 'Camera Service is healthy',
          description: '상태 메시지',
        },
        timestamp: {
          type: 'string',
          format: 'date-time',
          example: '2025-10-10T12:00:00.000Z',
          description: '응답 시간',
        },
        service: { type: 'string', example: 'camera-service', description: '서비스 이름' },
      },
    },
  })
  @ApiResponse({
    status: 503,
    description: '서비스 비정상 상태 - 데이터베이스 연결 실패 또는 내부 오류',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: {
          type: 'string',
          example: 'Database connection failed',
          description: '오류 메시지',
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async getHealth() {
    return this.gatewayService.proxyRequest('camera', '/camera/health', 'GET');
  }

  // Camera Registry
  @Post('registry')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 헬스체크')
  @ApiOperation({
    summary: '카메라 등록 (ONVIF 정보 추출)',
    description: `ONVIF 프로토콜을 사용하여 카메라의 상세 정보를 자동으로 추출합니다.

- 카메라 제조사, 모델명, 시리얼 번호 자동 추출
- 펌웨어 버전, 지원 프로토콜 정보 확인
- 실제 디바이스 등록 전 카메라 연결 테스트용으로 사용

**사용 시나리오:**
1. 새 카메라 설치 시 연결 테스트
2. 카메라 정보 자동 수집
3. 디바이스 등록 전 사전 검증`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        camera_id: {
          type: 'string',
          example: 'admin',
          description: '카메라 관리자 계정 ID (보통 admin)',
        },
        camera_pwd: {
          type: 'string',
          example: 'password123',
          description: '카메라 관리자 계정 비밀번호',
        },
        camera_ip: {
          type: 'string',
          example: '192.168.1.100',
          description: '카메라 IP 주소 (IPv4 형식)',
        },
        camera_port: {
          type: 'number',
          example: 80,
          description: '카메라 HTTP 포트 번호 (일반적으로 80 또는 8000)',
        },
      },
      required: ['camera_id', 'camera_pwd', 'camera_ip', 'camera_port'],
    },
  })
  @ApiResponse({
    status: 200,
    description: '카메라 정보 추출 성공 - ONVIF를 통해 카메라 상세 정보를 성공적으로 가져왔습니다.',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true, description: '요청 성공 여부' },
        message: {
          type: 'string',
          example: 'Camera information extracted successfully',
          description: '응답 메시지',
        },
        data: {
          type: 'object',
          properties: {
            camera_id: { type: 'string', example: 'admin', description: '요청한 카메라 ID' },
            camera_ip: { type: 'string', example: '192.168.1.100', description: '카메라 IP 주소' },
            camera_port: { type: 'number', example: 80, description: '카메라 포트 번호' },
            serial_number: {
              type: 'string',
              example: 'DS-2CD2085G1-I20220123',
              description: '카메라 시리얼 번호 (ONVIF에서 추출)',
            },
            model: { type: 'string', example: 'DS-2CD2085G1-I', description: '카메라 모델명' },
            manufacturer: { type: 'string', example: 'Hikvision', description: '제조사' },
            firmware_version: {
              type: 'string',
              example: 'V5.7.3 build 220815',
              description: '펌웨어 버전',
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - 필수 필드 누락, IP 주소 형식 오류, 또는 포트 번호 범위 초과',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Invalid IP address format' },
        errorCode: { type: 'string', example: 'BAD_REQUEST' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: '서버 오류 - ONVIF 연결 실패, 타임아웃, 인증 실패 등',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Failed to connect to camera: Connection timeout' },
        errorCode: { type: 'string', example: 'CAMERA_CONNECTION_ERROR' },
      },
    },
  })
  async registerCamera(@Body() body: any) {
    return this.gatewayService.proxyRequest('camera', '/camera/registry', 'POST', body);
  }

  // PTZ Control
  @Post('ptz/control')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 헬스체크')
  @ApiOperation({
    summary: 'PTZ 카메라 원격 제어',
    description: `PTZ(Pan-Tilt-Zoom) 카메라를 원격으로 제어합니다.

**지원 기능:**
- **Pan**: 좌우 회전 (PanLeft, PanRight)
- **Tilt**: 상하 회전 (TiltUp, TiltDown)
- **Zoom**: 줌 인/아웃 (ZoomTele, ZoomWide)

**제어 방식:**
- action: 'start' - 동작 시작 (계속 움직임)
- action: 'stop' - 동작 정지

**사용 예시:**
1. 카메라를 왼쪽으로 회전: action='start', code='PanLeft'
2. 카메라 회전 정지: action='stop', code='PanLeft'
3. 줌인: action='start', code='ZoomTele'

**주의사항:**
- PTZ 명령 후 반드시 stop 명령을 보내야 움직임이 멈춥니다.
- 동시에 여러 PTZ 명령을 보내지 마세요.`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        camera_id: {
          type: 'string',
          example: 'admin',
          description: '카메라 관리자 계정 ID',
        },
        camera_pwd: {
          type: 'string',
          example: 'password123',
          description: '카메라 관리자 계정 비밀번호',
        },
        camera_ip: {
          type: 'string',
          example: '192.168.1.100',
          description: '카메라 IP 주소',
        },
        camera_port: {
          type: 'number',
          example: 80,
          description: '카메라 포트 번호',
        },
        action: {
          type: 'string',
          enum: ['start', 'stop'],
          example: 'start',
          description: 'PTZ 동작 제어 (start: 움직임 시작, stop: 움직임 정지)',
        },
        code: {
          type: 'string',
          enum: ['ZoomTele', 'ZoomWide', 'TiltUp', 'TiltDown', 'PanLeft', 'PanRight'],
          example: 'ZoomTele',
          description: `PTZ 제어 코드
- ZoomTele: 줌 인 (확대)
- ZoomWide: 줌 아웃 (축소)
- TiltUp: 위로 기울이기
- TiltDown: 아래로 기울이기
- PanLeft: 왼쪽으로 회전
- PanRight: 오른쪽으로 회전`,
        },
        channel: {
          type: 'number',
          example: 1,
          default: 1,
          description: '카메라 채널 번호 (멀티 채널 카메라의 경우)',
        },
        arg1: {
          type: 'number',
          example: 0,
          default: 0,
          description: 'PTZ 제어 인자 1 (속도 등)',
        },
        arg2: {
          type: 'number',
          example: 0,
          default: 0,
          description: 'PTZ 제어 인자 2 (가속도 등)',
        },
        arg3: {
          type: 'number',
          example: 0,
          default: 0,
          description: 'PTZ 제어 인자 3 (기타 설정)',
        },
      },
      required: ['camera_id', 'camera_pwd', 'camera_ip', 'camera_port', 'action', 'code'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'PTZ 제어 명령이 성공적으로 실행되었습니다.',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true, description: '요청 성공 여부' },
        message: {
          type: 'string',
          example: 'PTZ control command executed successfully',
          description: '응답 메시지',
        },
        data: {
          type: 'object',
          properties: {
            action: { type: 'string', example: 'start', description: '실행된 액션' },
            code: { type: 'string', example: 'ZoomTele', description: '실행된 제어 코드' },
            status: { type: 'string', example: 'success', description: '실행 결과' },
            camera_ip: { type: 'string', example: '192.168.1.100', description: '대상 카메라 IP' },
            camera_port: { type: 'number', example: 80, description: '대상 카메라 포트' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - 지원하지 않는 PTZ 코드, 유효하지 않은 action 값',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Invalid PTZ code: InvalidCode' },
        errorCode: { type: 'string', example: 'INVALID_PTZ_CODE' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: '서버 오류 - 카메라 연결 실패, PTZ 미지원 기종, 타임아웃',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Camera does not support PTZ' },
        errorCode: { type: 'string', example: 'PTZ_NOT_SUPPORTED' },
      },
    },
  })
  async controlPtz(@Body() body: any) {
    return this.gatewayService.proxyRequest('camera', '/camera/ptz/control', 'POST', body);
  }

  // Model Management
  @Post('models')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Camera - 모델 관리')
  @ApiOperation({
    summary: '카메라 모델 등록',
    description: `새로운 카메라 모델을 시스템에 등록합니다.

**필수 정보:**
- vendor: 제조사 (Hikvision, Dahua 등)
- family: 제품군
- modelCode: 모델 코드 (UNIQUE)
- mount: 마운트 타입 (dome, bullet, ptz, other)
- sensorInches: 센서 크기 (인치)
- maxResolution: 최대 해상도
- maxFpsMain: 최대 FPS

**선택 정보:**
- varifocalRange, apertureMax, irDistanceM, wdrDb
- audioInOut, alarmInOut, sdMaxGb
- protectionIp, protectionIk
- poe, power12vdc
- codecSupport, onvifProfiles, protocols
- operatingTemp, totalBwMbps

**사용 사례:**
1. 새로운 카메라 모델 추가
2. 디바이스 등록 시 모델 정보 참조
3. 사양 기반 카메라 검색 및 필터링`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        vendor: { type: 'string', example: 'Dahua', description: '제조사' },
        family: { type: 'string', example: 'IPC-HFW4841', description: '제품군' },
        modelCode: {
          type: 'string',
          example: 'DH-IPC-HFW4841T-ZAS',
          description: '모델 코드 (UNIQUE)',
        },
        mount: {
          type: 'string',
          enum: ['dome', 'bullet', 'ptz', 'other'],
          example: 'bullet',
          description: '마운트 타입',
        },
        sensorInches: { type: 'number', example: 1.75, description: '센서 크기 (인치)' },
        maxResolution: { type: 'string', example: '3840x2160', description: '최대 해상도' },
        maxFpsMain: { type: 'number', example: 30, description: '최대 FPS (메인)' },
        varifocalRange: { type: 'string', example: '2.8-12mm', description: '가변 초점 범위' },
        apertureMax: { type: 'string', example: 'F1.4', description: '최대 조리개' },
        irDistanceM: { type: 'number', example: 30, description: '적외선 거리 (미터)' },
        wdrDb: { type: 'number', example: 120, description: 'WDR (dB)' },
        audioInOut: { type: 'string', example: '1/1', description: '오디오 입출력' },
        alarmInOut: { type: 'string', example: '2/2', description: '알람 입출력' },
        sdMaxGb: { type: 'number', example: 256, description: '최대 SD 카드 용량 (GB)' },
        protectionIp: { type: 'string', example: 'IP67', description: '방수 등급' },
        protectionIk: { type: 'string', example: 'IK10', description: '충격 방지 등급' },
        poe: { type: 'boolean', example: true, description: 'PoE 지원' },
        power12vdc: { type: 'boolean', example: false, description: '12V DC 전원 지원' },
        codecSupport: {
          type: 'array',
          items: { type: 'string' },
          example: ['H.264', 'H.265'],
          description: '지원 코덱',
        },
        onvifProfiles: {
          type: 'array',
          items: { type: 'string' },
          example: ['S', 'T'],
          description: 'ONVIF 프로필',
        },
        protocols: {
          type: 'array',
          items: { type: 'string' },
          example: ['RTSP', 'ONVIF'],
          description: '지원 프로토콜',
        },
        operatingTemp: { type: 'string', example: '-30°C ~ 60°C', description: '작동 온도 범위' },
        totalBwMbps: { type: 'number', example: 100, description: '총 대역폭 (Mbps)' },
      },
      required: [
        'vendor',
        'family',
        'modelCode',
        'mount',
        'sensorInches',
        'maxResolution',
        'maxFpsMain',
      ],
    },
  })
  @ApiResponse({
    status: 201,
    description: '카메라 모델 생성 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Model created successfully' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            manufacturer: { type: 'string' },
            modelNumber: { type: 'string' },
            name: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - 필수 필드 누락 또는 유효하지 않은 데이터',
  })
  @ApiResponse({ status: 409, description: '중복된 모델 번호' })
  async createModel(@Body() body: any) {
    return this.gatewayService.proxyRequest('camera', '/camera/models', 'POST', body);
  }

  // Model Management (목록 조회를 :id 조회보다 먼저 선언)
  @Get('models')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 모델 관리')
  @ApiOperation({
    summary: '카메라 모델 목록 조회',
    description:
      '등록된 카메라 모델 목록을 페이징하여 조회합니다. 제조사명, 모델명으로 검색 가능합니다.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '페이지 번호 (기본값: 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: '페이지당 항목 수 (기본값: 10, 최대: 100)',
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: '검색어 (제조사명 또는 모델명)',
    example: 'Hikvision',
  })
  @ApiResponse({
    status: 200,
    description: '카메라 모델 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Models retrieved successfully' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              manufacturer: { type: 'string', example: 'Hikvision' },
              modelNumber: { type: 'string', example: 'DS-2CD2085G1-I' },
              name: { type: 'string', example: 'Hikvision 8MP Bullet Camera' },
              category: { type: 'string', example: 'IP_CAMERA' },
              hasPtz: { type: 'boolean', example: false },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        pagination: {
          type: 'object',
          properties: {
            page: { type: 'number', example: 1 },
            limit: { type: 'number', example: 10 },
            total: { type: 'number', example: 45 },
            pages: { type: 'number', example: 5 },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 쿼리 파라미터' })
  async listModels(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (search) queryParams.append('search', search);

    const queryString = queryParams.toString();
    const url = queryString ? `/camera/models?${queryString}` : '/camera/models';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Get('models/:id')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 모델 관리')
  @ApiOperation({
    summary: '카메라 모델 상세 조회',
    description: '특정 카메라 모델의 상세 정보를 조회합니다.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: '카메라 모델 ID (UUID)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: '카메라 모델 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Model retrieved successfully' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            manufacturer: { type: 'string', example: 'Hikvision' },
            modelNumber: { type: 'string', example: 'DS-2CD2085G1-I' },
            name: { type: 'string', example: 'Hikvision 8MP Bullet Camera' },
            description: { type: 'string' },
            category: { type: 'string', example: 'IP_CAMERA' },
            supportedProtocols: { type: 'array', items: { type: 'string' } },
            resolution: { type: 'string' },
            hasAudio: { type: 'boolean' },
            hasPtz: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: '카메라 모델을 찾을 수 없음' })
  async getModel(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/models/${id}`, 'GET');
  }

  @Put('models/:id')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 모델 관리')
  @ApiOperation({
    summary: '카메라 모델 수정',
    description: '카메라 모델의 정보를 수정합니다. 수정하려는 필드만 전송하면 됩니다.',
  })
  @ApiParam({ name: 'id', type: String, description: '카메라 모델 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Hikvision 8MP Bullet Camera V2', description: '모델명' },
        description: {
          type: 'string',
          example: '개선된 8MP 적외선 불릿 카메라',
          description: '모델 설명',
        },
        resolution: { type: 'string', example: '3840x2160', description: '해상도' },
        hasAudio: { type: 'boolean', example: true, description: '오디오 지원 여부' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '카메라 모델 수정 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Model updated successfully' },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({ status: 404, description: '카메라 모델을 찾을 수 없음' })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  async updateModel(@Param('id') id: string, @Body() body: any) {
    return this.gatewayService.proxyRequest('camera', `/camera/models/${id}`, 'PUT', body);
  }

  @Delete('models/:id')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 모델 관리')
  @ApiOperation({
    summary: '카메라 모델 삭제',
    description:
      '카메라 모델을 삭제합니다. 해당 모델을 사용하는 디바이스가 없는 경우에만 삭제 가능합니다.',
  })
  @ApiParam({ name: 'id', type: String, description: '카메라 모델 ID (UUID)' })
  @ApiResponse({
    status: 200,
    description: '카메라 모델 삭제 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Model deleted successfully' },
        data: { type: 'object', properties: { id: { type: 'string' } } },
      },
    },
  })
  @ApiResponse({ status: 404, description: '카메라 모델을 찾을 수 없음' })
  @ApiResponse({ status: 409, description: '해당 모델을 사용하는 디바이스가 존재하여 삭제 불가' })
  async deleteModel(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/models/${id}`, 'DELETE');
  }

  // Device Management
  @Post('devices')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Camera - 장치 관리')
  @ApiOperation({
    summary: '카메라 디바이스 등록',
    description: `새로운 카메라 디바이스를 시스템에 등록합니다.

**필수 정보:**
- partnerId: 파트너 ID (UUID)
- modelId: 카메라 모델 ID (UUID)
- cameraKey: 카메라 고유 키 (UNIQUE)
- name: 디바이스 이름
- status: 디바이스 상태 (기본값: provisioned)

**선택 정보:**
- credentialUsername/credentialPassword: 카메라 접속 정보
- locationLabel: 설치 위치
- latitude/longitude: GPS 좌표
- installHeightM: 설치 높이 (미터)
- orientationDeg: 카메라 방향 (도)
- tags: 태그 목록
- meta: 메타데이터

**참고:**
네트워크 정보(IP, Port)는 디바이스 생성 후 별도로 등록합니다.
POST /api/v1/camera/devices/{deviceId}/network-interfaces

**활용:**
- 실시간 스트리밍 설정
- 카메라 모니터링
- 파트너별 카메라 관리`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        partnerId: {
          type: 'string',
          format: 'uuid',
          description: '파트너 ID',
          example: '8730421c-c728-4b11-b513-2818c428a919',
        },
        modelId: {
          type: 'string',
          format: 'uuid',
          description: '카메라 모델 ID',
          example: '123e4567-e89b-12d3-a456-426614174000',
        },
        cameraKey: {
          type: 'string',
          description: '카메라 고유 키 (UNIQUE)',
          example: 'CAM-SKYLIFE-001',
        },
        name: {
          type: 'string',
          description: '디바이스 이름',
          example: '1층 로비 카메라',
        },
        status: {
          type: 'string',
          enum: ['provisioned', 'active', 'inactive', 'maintenance', 'error'],
          default: 'provisioned',
          description: '디바이스 상태',
          example: 'provisioned',
        },
        credentialUsername: {
          type: 'string',
          description: '카메라 접속 사용자명',
          example: 'admin',
        },
        credentialPassword: {
          type: 'string',
          description: '카메라 접속 비밀번호',
          example: 'password123',
        },
        locationLabel: {
          type: 'string',
          description: '설치 위치',
          example: 'A동 1층 로비',
        },
        latitude: {
          type: 'number',
          description: '위도 (GPS 좌표)',
          example: 37.566535,
        },
        longitude: {
          type: 'number',
          description: '경도 (GPS 좌표)',
          example: 126.977969,
        },
        installHeightM: {
          type: 'number',
          description: '설치 높이 (미터)',
          example: 2.5,
        },
        orientationDeg: {
          type: 'number',
          description: '카메라 방향 (0-360도)',
          example: 90.0,
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: '태그 목록',
          example: ['로비', '입구'],
        },
        meta: {
          type: 'object',
          description: '메타데이터 (JSON)',
          example: { floor: '1F', zone: 'A' },
        },
      },
      required: ['partnerId', 'modelId', 'cameraKey', 'name', 'status'],
    },
  })
  @ApiResponse({
    status: 201,
    description: '카메라 디바이스 등록 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Device created successfully' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            serialNumber: { type: 'string' },
            ipAddress: { type: 'string' },
            status: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - 필수 필드 누락 또는 유효하지 않은 데이터',
  })
  @ApiResponse({ status: 409, description: '중복된 시리얼 번호 또는 IP 주소' })
  async createDevice(@Body() body: any) {
    return this.gatewayService.proxyRequest('camera', '/camera/devices', 'POST', body);
  }

  // Device Management (목록 조회를 :id 조회보다 먼저 선언)
  @Get('devices')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 장치 관리')
  @ApiOperation({
    summary: '카메라 디바이스 목록 조회',
    description:
      '등록된 카메라 디바이스 목록을 페이징하여 조회합니다. 이름, 위치, 상태, 파트너 ID로 필터링 가능합니다.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '페이지 번호 (기본값: 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: '페이지당 항목 수 (기본값: 10)',
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: '검색어 (디바이스 이름 또는 위치)',
    example: '로비',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: String,
    description: '디바이스 상태',
    enum: ['provisioned', 'active', 'inactive', 'maintenance', 'error'],
    example: 'active',
  })
  @ApiQuery({ name: 'partnerId', required: false, type: String, description: '파트너 ID로 필터링' })
  @ApiResponse({
    status: 200,
    description: '카메라 디바이스 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string', example: '1층 로비 카메라' },
              serialNumber: { type: 'string' },
              ipAddress: { type: 'string' },
              location: { type: 'string' },
              status: { type: 'string', example: 'ACTIVE' },
              model: { type: 'object' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        pagination: { type: 'object' },
      },
    },
  })
  async listDevices(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('partnerId') partnerId?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (search) queryParams.append('search', search);
    if (status) queryParams.append('status', status);
    if (partnerId) queryParams.append('partnerId', partnerId);

    const queryString = queryParams.toString();
    const url = queryString ? `/camera/devices?${queryString}` : '/camera/devices';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Get('devices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 장치 관리')
  @ApiOperation({
    summary: '카메라 디바이스 상세 조회',
    description: '특정 카메라 디바이스의 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', type: String, description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 200, description: '디바이스 조회 성공' })
  @ApiResponse({ status: 404, description: '디바이스를 찾을 수 없음' })
  async getDevice(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}`, 'GET');
  }

  @Put('devices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 장치 관리')
  @ApiOperation({
    summary: '카메라 디바이스 정보 수정',
    description: `등록된 카메라 디바이스의 정보를 수정합니다.

**수정 가능 항목:**
- 디바이스 이름 및 위치
- 네트워크 정보 (IP, 포트)
- RTSP URL
- 접속 계정 정보

**주의사항:**
- 수정하려는 필드만 포함하여 요청 (부분 업데이트)
- serialNumber는 수정 불가`,
  })
  @ApiParam({ name: 'id', type: String, description: '디바이스 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: '1층 로비 카메라', description: '디바이스 이름' },
        location: { type: 'string', example: 'A동 1층 로비', description: '설치 위치' },
        ipAddress: { type: 'string', example: '192.168.1.101', description: 'IP 주소' },
        port: { type: 'number', example: 80, description: '포트 번호' },
        rtspUrl: { type: 'string', description: 'RTSP URL' },
      },
    },
  })
  @ApiResponse({ status: 200, description: '디바이스 수정 성공' })
  @ApiResponse({ status: 404, description: '디바이스를 찾을 수 없음' })
  async updateDevice(@Param('id') id: string, @Body() body: any) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}`, 'PUT', body);
  }

  @Put('devices/:id/status')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 장치 관리')
  @ApiOperation({
    summary: '카메라 디바이스 상태 변경',
    description: `카메라 디바이스의 작동 상태를 변경합니다.

**지원 상태:**
- **ACTIVE**: 정상 작동 중
- **INACTIVE**: 비활성화 (일시 중지)
- **MAINTENANCE**: 유지보수 중
- **ERROR**: 오류 상태

**사용 시나리오:**
1. 유지보수 시작: ACTIVE → MAINTENANCE
2. 유지보수 완료: MAINTENANCE → ACTIVE
3. 카메라 비활성화: ACTIVE → INACTIVE
4. 장애 발생 시: 자동으로 ERROR로 변경`,
  })
  @ApiParam({ name: 'id', type: String, description: '디바이스 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['provisioned', 'active', 'inactive', 'maintenance', 'error'],
          example: 'maintenance',
          description: '변경할 상태',
        },
      },
      required: ['status'],
    },
  })
  @ApiResponse({ status: 200, description: '디바이스 상태 변경 성공' })
  @ApiResponse({ status: 404, description: '디바이스를 찾을 수 없음' })
  async updateDeviceStatus(@Param('id') id: string, @Body() body: any) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}/status`, 'PUT', body);
  }

  @Delete('devices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 장치 관리')
  @ApiOperation({
    summary: '카메라 디바이스 삭제',
    description: '디바이스를 시스템에서 삭제합니다.',
  })
  @ApiParam({ name: 'id', type: String, description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 200, description: '디바이스 삭제 성공' })
  @ApiResponse({ status: 404, description: '디바이스를 찾을 수 없음' })
  async deleteDevice(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/devices/${id}`, 'DELETE');
  }

  @Post('devices/bulk-import')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Camera - 장치 관리')
  @ApiOperation({
    summary: '엑셀 파일로 디바이스 일괄 등록',
    description: `file-upload 서비스에 업로드된 엑셀 파일 ID를 사용하여 여러 카메라 디바이스를 한 번에 등록합니다.

**사용 프로세스:**
1. **파일 업로드**: \`POST /api/v1/file-upload/files/upload\`로 엑셀 파일 업로드
   - 반환된 응답에서 \`fileId\`를 복사
2. **일괄 등록**: 이 엔드포인트로 \`fileId\`를 전달하여 디바이스 일괄 등록

**엑셀 파일 형식:**
첫 번째 행은 헤더여야 하며, 다음 컬럼들을 포함해야 합니다:

| 컬럼명 | 필수 | 설명 | 예시 |
|--------|------|------|------|
| name | ✓ | 디바이스 이름 | 1층 로비 카메라 |
| modelId | ✓ | 카메라 모델 ID (UUID) | cf8b0a9d-dbd7-4978-852d-b9e244872133 |
| serialNumber | ✓ | 시리얼 번호 (중복 불가) | SN12345 |
| ipAddress | ✓ | IP 주소 (중복 불가) | 192.168.1.100 |
| port | | 포트 번호 (기본값: 80) | 80 |
| username | | 접속 사용자명 | admin |
| password | | 접속 비밀번호 | admin123 |
| location | | 설치 위치 | 1층 로비 |
| partnerId | | 파트너 ID (UUID) | |
| rtspUrl | | RTSP URL | rtsp://... |
| status | | 디바이스 상태 (기본값: ACTIVE) | ACTIVE |

**제약사항:**
- 최대 레코드 수: 1000개
- 지원 형식: .xlsx, .xls`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        fileId: {
          type: 'string',
          format: 'uuid',
          example: '123e4567-e89b-12d3-a456-426614174000',
          description: 'file-upload 서비스에 업로드된 엑셀 파일의 ID',
        },
      },
      required: ['fileId'],
    },
  })
  @ApiResponse({
    status: 201,
    description: '디바이스 일괄 등록 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: {
          type: 'string',
          example: 'Bulk import completed: 45 created, 2 failed',
        },
        data: {
          type: 'object',
          properties: {
            total: { type: 'number', example: 47, description: '전체 레코드 수' },
            created: { type: 'number', example: 45, description: '성공적으로 생성된 수' },
            failed: { type: 'number', example: 2, description: '실패한 수' },
            errors: {
              type: 'array',
              description: '실패한 행의 오류 정보',
              items: {
                type: 'object',
                properties: {
                  row: { type: 'number', example: 3, description: '엑셀 행 번호' },
                  data: { type: 'object', description: '해당 행의 데이터' },
                  error: {
                    type: 'string',
                    example: 'Duplicate serial number',
                    description: '오류 메시지',
                  },
                },
              },
            },
            devices: {
              type: 'array',
              description: '성공적으로 생성된 디바이스 목록',
              items: { type: 'object' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 - fileId 누락, 파일 형식 오류, 필수 필드 누락 등',
  })
  @ApiResponse({ status: 404, description: '파일을 찾을 수 없음' })
  async bulkImportDevices(@Body() body: { fileId: string }) {
    return this.gatewayService.proxyRequest('camera', '/camera/devices/bulk-import', 'POST', body);
  }

  // Network Interface Management
  @Post('devices/:deviceId/network-interfaces')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Camera - 네트워크')
  @ApiOperation({
    summary: '네트워크 인터페이스 등록',
    description: `카메라 디바이스의 네트워크 인터페이스를 등록합니다.

**용도:**
멀티 네트워크 환경에서 카메라의 여러 네트워크 인터페이스를 관리합니다.
예: eth0 (관리망), eth1 (스트리밍망)

**입력 정보:**
- 인터페이스 이름 (eth0, wlan0 등)
- IP 주소 및 서브넷 마스크
- 게이트웨이 정보

**활용 사례:**
- 네트워크 분리 (관리/스트리밍)
- 이중화 구성`,
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'eth0', description: '인터페이스 이름' },
        ipAddress: { type: 'string', example: '192.168.1.100', description: 'IP 주소' },
        subnet: { type: 'string', example: '255.255.255.0', description: '서브넷 마스크' },
        gateway: { type: 'string', example: '192.168.1.1', description: '게이트웨이 주소' },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: '네트워크 인터페이스 생성 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { type: 'object' },
      },
    },
  })
  async createNetworkInterface(@Param('deviceId') deviceId: string, @Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/network-interfaces`,
      'POST',
      body,
    );
  }

  @Get('devices/:deviceId/network-interfaces')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 네트워크')
  @ApiOperation({
    summary: '네트워크 인터페이스 목록',
    description: '카메라 디바이스의 네트워크 인터페이스 목록을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 200, description: '네트워크 인터페이스 목록 조회 성공' })
  async listNetworkInterfaces(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/network-interfaces`,
      'GET',
    );
  }

  // Stream Profile Management
  @Post('devices/:deviceId/stream-profiles')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Camera - 스트림 프로필')
  @ApiOperation({
    summary: '스트림 프로필 생성',
    description: `카메라의 스트림 프로필을 생성합니다.

**스트림 프로필이란?**
카메라가 생성하는 영상 스트림의 품질과 설정을 정의하는 프리셋입니다.

**설정 항목:**
- 해상도 (1920x1080, 1280x720 등)
- 비디오 코덱 (H.264, H.265)
- 비트레이트 및 프레임레이트
- 오디오 설정

**일반적인 구성:**
- 메인 스트림: 고화질 (1080p, 4Mbps) - 녹화용
- 서브 스트림: 저화질 (720p, 1Mbps) - 실시간 모니터링용`,
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'HD 메인 스트림', description: '프로필 이름' },
        codec: {
          type: 'string',
          example: 'H.264',
          description: '비디오 코덱',
          enum: ['H.264', 'H.265', 'MJPEG'],
        },
        resolution: { type: 'string', example: '1920x1080', description: '해상도' },
        bitrate: { type: 'number', example: 4096, description: '비트레이트 (kbps)' },
        framerate: { type: 'number', example: 30, description: '프레임레이트 (fps)' },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: '스트림 프로필 생성 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { type: 'object' },
      },
    },
  })
  async createStreamProfile(@Param('deviceId') deviceId: string, @Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/stream-profiles`,
      'POST',
      body,
    );
  }

  @Get('devices/:deviceId/stream-profiles')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 스트림 프로필')
  @ApiOperation({
    summary: '스트림 프로필 목록',
    description: '카메라의 스트림 프로필 목록을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 200, description: '스트림 프로필 목록 조회 성공' })
  async listStreamProfiles(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/stream-profiles`,
      'GET',
    );
  }

  // Publish Target Management
  @Post('devices/:deviceId/publish-targets')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Camera - 발행 대상')
  @ApiOperation({
    summary: '퍼블리시 타겟 생성 (스트림 송출 목적지)',
    description: `카메라 스트림을 전송할 목적지를 설정합니다.

**퍼블리시 타겟이란?**
카메라의 영상 스트림을 외부 서버나 플랫폼으로 전송하기 위한 목적지 설정입니다.

**지원 프로토콜:**
- RTMP: YouTube, Facebook 등 라이브 스트리밍
- RTSP: VLC, FFmpeg 등 미디어 플레이어
- HLS: 웹 브라우저 재생
- WebRTC: 실시간 양방향 통신

**사용 사례:**
1. YouTube 라이브 송출
2. 자체 미디어 서버로 전송
3. CDN 배포
4. 다중 플랫폼 동시 송출`,
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'YouTube 라이브', description: '타겟 이름' },
        targetUrl: {
          type: 'string',
          example: 'rtmp://a.rtmp.youtube.com/live2/xxxx-xxxx-xxxx',
          description: '송출 URL',
        },
        protocol: {
          type: 'string',
          example: 'RTMP',
          description: '프로토콜',
          enum: ['RTMP', 'RTSP', 'HLS', 'WebRTC'],
        },
        streamKey: {
          type: 'string',
          example: 'xxxx-xxxx-xxxx',
          description: '스트림 키 (RTMP 등에서 사용)',
        },
        isActive: { type: 'boolean', example: true, description: '활성화 여부' },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: '퍼블리시 타겟 생성 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Publish target created successfully' },
        data: { type: 'object' },
      },
    },
  })
  async createPublishTarget(@Param('deviceId') deviceId: string, @Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/publish-targets`,
      'POST',
      body,
    );
  }

  @Get('devices/:deviceId/publish-targets')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 발행 대상')
  @ApiOperation({
    summary: '퍼블리시 타겟 목록',
    description: '카메라의 퍼블리시 타겟 목록을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 200, description: '퍼블리시 타겟 목록 조회 성공' })
  async listPublishTargets(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/publish-targets`,
      'GET',
    );
  }

  // Health Check Management
  @Get('devices/:deviceId/health-checks')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 모니터링')
  @ApiOperation({
    summary: '헬스체크 이력 조회',
    description: '카메라 디바이스의 헬스체크 이력을 조회합니다.',
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiResponse({ status: 200, description: '헬스체크 이력 조회 성공' })
  async listHealthChecks(@Param('deviceId') deviceId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/devices/${deviceId}/health-checks`,
      'GET',
    );
  }

  // Audit Log Management
  @Get('audit-logs')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 모니터링')
  @ApiOperation({
    summary: '감사 로그 목록',
    description: '카메라 시스템의 모든 변경 사항에 대한 감사 로그를 조회합니다.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '페이지 번호', example: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: '페이지당 항목 수',
    example: 10,
  })
  @ApiQuery({
    name: 'entityType',
    required: false,
    type: String,
    description: '엔티티 타입 (Model, Device 등)',
  })
  @ApiQuery({ name: 'entityId', required: false, type: String, description: '엔티티 ID' })
  @ApiQuery({
    name: 'action',
    required: false,
    type: String,
    description: '액션 타입 (CREATE, UPDATE, DELETE)',
  })
  @ApiResponse({ status: 200, description: '감사 로그 목록 조회 성공' })
  async listAuditLogs(
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('action') action?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());
    if (entityType) queryParams.append('entityType', entityType);
    if (entityId) queryParams.append('entityId', entityId);
    if (action) queryParams.append('action', action);

    const queryString = queryParams.toString();
    const url = queryString ? `/camera/audit-logs?${queryString}` : '/camera/audit-logs';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  // Device Status History
  @Get('devices/:deviceId/status-history')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 모니터링')
  @ApiOperation({
    summary: '디바이스 상태 이력 조회',
    description:
      '카메라 디바이스의 상태 변경 이력을 시간순으로 조회합니다. 장애 분석 및 모니터링에 활용됩니다.',
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '페이지 번호', example: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: '페이지당 항목 수',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: '디바이스 상태 이력 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'ACTIVE' },
              previousStatus: { type: 'string', example: 'INACTIVE' },
              changedAt: { type: 'string', format: 'date-time' },
              reason: { type: 'string' },
            },
          },
        },
        pagination: { type: 'object' },
      },
    },
  })
  async listDeviceStatusHistory(
    @Param('deviceId') deviceId: string,
    @Headers() headers: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page.toString());
    if (limit) queryParams.append('limit', limit.toString());

    const queryString = queryParams.toString();
    const url = queryString
      ? `/camera/devices/${deviceId}/status-history?${queryString}`
      : `/camera/devices/${deviceId}/status-history`;

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  // =====================================================================
  // Firmware Management
  // =====================================================================

  @Post('firmwares')
  @HttpCode(HttpStatus.CREATED)
  @ApiTags('Camera - 펌웨어 관리')
  @ApiOperation({
    summary: '펌웨어 등록',
    description: `새로운 카메라 펌웨어 버전을 시스템에 등록합니다.

**등록 정보:**
- 펌웨어 버전, 빌드 번호
- 릴리스 날짜, 파일 크기
- 다운로드 URL, 체크섬
- 릴리스 노트, 호환성 정보

**사용 사례:**
- 새 펌웨어 버전 출시 시 등록
- 펌웨어 업데이트 관리`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        modelId: {
          type: 'string',
          format: 'uuid',
          example: '123e4567-e89b-12d3-a456-426614174000',
          description: '카메라 모델 ID',
        },
        version: {
          type: 'string',
          example: 'V2.840.0000000.42.R.20231020',
          description: '펌웨어 버전',
        },
        buildNumber: { type: 'string', example: '42', description: '빌드 번호' },
        releaseDate: {
          type: 'string',
          format: 'date',
          example: '2023-10-20',
          description: '릴리스 날짜',
        },
        fileSizeBytes: { type: 'number', example: 52428800, description: '파일 크기 (바이트)' },
        checksumMd5: {
          type: 'string',
          example: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6',
          description: 'MD5 체크섬',
        },
        checksumSha256: { type: 'string', description: 'SHA256 체크섬' },
        downloadUrl: {
          type: 'string',
          format: 'uri',
          example: 'https://firmware.example.com/camera_v2.840.zip',
          description: '다운로드 URL',
        },
        isStable: { type: 'boolean', example: true, description: '안정 버전 여부' },
        isLatest: { type: 'boolean', example: false, description: '최신 버전 여부' },
        releaseNotes: { type: 'string', description: '릴리스 노트' },
        compatibilityMatrix: { type: 'object', description: '호환성 매트릭스 (JSON)' },
        installationInstructions: { type: 'string', description: '설치 가이드' },
      },
      required: ['modelId', 'version', 'releaseDate', 'fileSizeBytes'],
    },
  })
  @ApiResponse({ status: 201, description: '펌웨어 등록 성공' })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 409, description: '중복된 펌웨어 버전' })
  async createFirmware(@Body() body: any) {
    return this.gatewayService.proxyRequest('camera', '/camera/firmwares', 'POST', body);
  }

  @Get('firmwares/models/:modelId/list')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 관리')
  @ApiOperation({
    summary: '모델별 펌웨어 목록 조회',
    description: `특정 카메라 모델의 펌웨어 버전 목록을 조회합니다.

**필터 옵션:**
- 안정 버전만 조회
- 최신 버전만 조회

**활용:**
- 업데이트 가능한 펌웨어 목록 제공
- 버전 비교 및 선택`,
  })
  @ApiParam({ name: 'modelId', type: String, description: '카메라 모델 ID' })
  @ApiQuery({
    name: 'stable_only',
    required: false,
    type: Boolean,
    description: '안정 버전만 조회',
    example: true,
  })
  @ApiQuery({
    name: 'latest',
    required: false,
    type: Boolean,
    description: '최신 버전만 조회',
    example: false,
  })
  @ApiResponse({
    status: 200,
    description: '펌웨어 목록 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              version: { type: 'string', example: 'V2.840.0000000.42.R.20231020' },
              releaseDate: { type: 'string', format: 'date' },
              isStable: { type: 'boolean' },
              isLatest: { type: 'boolean' },
              fileSizeBytes: { type: 'number' },
            },
          },
        },
        total: { type: 'number' },
      },
    },
  })
  async listFirmwaresByModel(
    @Param('modelId') modelId: string,
    @Headers() headers: any,
    @Query('stable_only') stableOnly?: string,
    @Query('latest') latest?: string,
  ) {
    const queryParams = new URLSearchParams();
    if (stableOnly !== undefined) queryParams.append('stable_only', stableOnly);
    if (latest !== undefined) queryParams.append('latest', latest);

    const queryString = queryParams.toString();
    const url = queryString
      ? `/camera/firmwares/models/${modelId}/list?${queryString}`
      : `/camera/firmwares/models/${modelId}/list`;

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Get('firmwares/distribution')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 관리')
  @ApiOperation({
    summary: '펌웨어 버전 분포 조회',
    description: `디바이스들의 펌웨어 버전 분포를 조회합니다.

**제공 정보:**
- 각 펌웨어 버전별 디바이스 수
- 버전별 비율
- 모델별 분포

**활용:**
- 펌웨어 업데이트 계획 수립
- 구버전 사용 디바이스 파악`,
  })
  @ApiQuery({
    name: 'model_id',
    required: false,
    type: String,
    description: '특정 모델로 필터링',
  })
  @ApiResponse({
    status: 200,
    description: '버전 분포 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              version: { type: 'string' },
              deviceCount: { type: 'number' },
              percentage: { type: 'number' },
            },
          },
        },
      },
    },
  })
  async getFirmwareDistribution(@Headers() headers: any, @Query('model_id') modelId?: string) {
    const queryParams = new URLSearchParams();
    if (modelId) queryParams.append('model_id', modelId);

    const queryString = queryParams.toString();
    const url = queryString
      ? `/camera/firmwares/distribution?${queryString}`
      : '/camera/firmwares/distribution';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Get('firmwares/dashboard')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 관리')
  @ApiOperation({
    summary: '펌웨어 업데이트 대시보드',
    description: `전체 펌웨어 업데이트 현황을 한눈에 조회합니다.

**제공 정보:**
- 진행 중인 업데이트
- 완료/실패 통계
- 대기 중인 업데이트

**활용:**
- 업데이트 진행 상황 모니터링
- 문제 디바이스 파악`,
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: String,
    description: '특정 상태로 필터링 (pending, in_progress, completed, failed)',
  })
  @ApiResponse({
    status: 200,
    description: '대시보드 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            total: { type: 'number', description: '전체 업데이트 수' },
            pending: { type: 'number', description: '대기 중' },
            inProgress: { type: 'number', description: '진행 중' },
            completed: { type: 'number', description: '완료' },
            failed: { type: 'number', description: '실패' },
            cancelled: { type: 'number', description: '취소됨' },
          },
        },
      },
    },
  })
  async getFirmwareDashboard(@Headers() headers: any, @Query('status') status?: string) {
    const queryParams = new URLSearchParams();
    if (status) queryParams.append('status', status);

    const queryString = queryParams.toString();
    const url = queryString
      ? `/camera/firmwares/dashboard?${queryString}`
      : '/camera/firmwares/dashboard';

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Get('firmwares/:id')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 관리')
  @ApiOperation({
    summary: '펌웨어 상세 조회',
    description: '특정 펌웨어의 상세 정보를 조회합니다.',
  })
  @ApiParam({ name: 'id', type: String, description: '펌웨어 ID (UUID)' })
  @ApiResponse({
    status: 200,
    description: '펌웨어 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            modelId: { type: 'string', format: 'uuid' },
            version: { type: 'string' },
            buildNumber: { type: 'string' },
            releaseDate: { type: 'string', format: 'date' },
            fileSizeBytes: { type: 'number' },
            downloadUrl: { type: 'string' },
            releaseNotes: { type: 'string' },
            compatibilityMatrix: { type: 'object' },
            installationInstructions: { type: 'string' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: '펌웨어를 찾을 수 없음' })
  async getFirmware(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/firmwares/${id}`, 'GET');
  }

  @Put('firmwares/:id/mark-latest')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 관리')
  @ApiOperation({
    summary: '펌웨어를 최신 버전으로 설정',
    description: `특정 펌웨어를 최신 버전으로 표시합니다.

**효과:**
- 해당 펌웨어의 isLatest 플래그가 true로 설정됨
- 같은 모델의 다른 펌웨어들은 isLatest가 false로 변경됨

**사용 시기:**
- 새 펌웨어 출시 후 최신 버전 지정
- 특정 버전을 권장 버전으로 설정`,
  })
  @ApiParam({ name: 'id', type: String, description: '펌웨어 ID (UUID)' })
  @ApiResponse({ status: 200, description: '최신 버전 설정 성공' })
  @ApiResponse({ status: 404, description: '펌웨어를 찾을 수 없음' })
  async markFirmwareAsLatest(@Param('id') id: string) {
    return this.gatewayService.proxyRequest('camera', `/camera/firmwares/${id}/mark-latest`, 'PUT');
  }

  // =====================================================================
  // Firmware Update Operations
  // =====================================================================

  @Post('firmwares/devices/:deviceId/update')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiTags('Camera - 펌웨어 업데이트')
  @ApiOperation({
    summary: '디바이스 펌웨어 업데이트',
    description: `특정 디바이스의 펌웨어를 업데이트합니다.

**업데이트 프로세스:**
1. 펌웨어 다운로드
2. 체크섬 검증
3. 디바이스에 전송
4. 설치 및 재부팅

**주의사항:**
- 업데이트 중 디바이스 접근 불가
- 전원 차단 시 복구 불가능할 수 있음`,
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        firmwareId: { type: 'string', format: 'uuid', description: '업데이트할 펌웨어 ID' },
        scheduledAt: { type: 'string', format: 'date-time', description: '예약 시간 (선택사항)' },
        forceUpdate: { type: 'boolean', default: false, description: '강제 업데이트 여부' },
      },
      required: ['firmwareId'],
    },
  })
  @ApiResponse({ status: 202, description: '업데이트 요청 접수' })
  @ApiResponse({ status: 404, description: '디바이스 또는 펌웨어를 찾을 수 없음' })
  async updateDeviceFirmware(@Param('deviceId') deviceId: string, @Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/firmwares/devices/${deviceId}/update`,
      'POST',
      body,
    );
  }

  @Post('firmwares/batch-update')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiTags('Camera - 펌웨어 업데이트')
  @ApiOperation({
    summary: '일괄 펌웨어 업데이트',
    description: `여러 디바이스의 펌웨어를 동시에 업데이트합니다.

**사용 시나리오:**
- 동일 모델의 여러 디바이스 업데이트
- 특정 버전 이하의 모든 디바이스 업그레이드
- 야간 일괄 업데이트

**장점:**
- 관리 효율성
- 버전 통일
- 작업 자동화`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        deviceIds: {
          type: 'array',
          items: { type: 'string', format: 'uuid' },
          description: '업데이트할 디바이스 ID 목록',
        },
        firmwareId: { type: 'string', format: 'uuid', description: '업데이트할 펌웨어 ID' },
        scheduledAt: { type: 'string', format: 'date-time', description: '예약 시간' },
      },
      required: ['deviceIds', 'firmwareId'],
    },
  })
  @ApiResponse({
    status: 202,
    description: '일괄 업데이트 요청 접수',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Batch update initiated' },
        data: {
          type: 'object',
          properties: {
            total: { type: 'number', description: '전체 디바이스 수' },
            updates: { type: 'array', description: '생성된 업데이트 목록' },
          },
        },
      },
    },
  })
  async batchUpdateFirmware(@Body() body: any) {
    return this.gatewayService.proxyRequest(
      'camera',
      '/camera/firmwares/batch-update',
      'POST',
      body,
    );
  }

  @Get('firmwares/updates/:updateId')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 업데이트')
  @ApiOperation({
    summary: '펌웨어 업데이트 상태 조회',
    description: `펌웨어 업데이트의 현재 상태를 조회합니다.

**제공 정보:**
- 현재 진행 상황 (pending, downloading, installing, completed, failed)
- 진행률 (%)
- 오류 메시지 (실패 시)
- 시작/완료 시간`,
  })
  @ApiParam({ name: 'updateId', type: String, description: '업데이트 ID (UUID)' })
  @ApiResponse({
    status: 200,
    description: '업데이트 상태 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            deviceId: { type: 'string', format: 'uuid' },
            firmwareId: { type: 'string', format: 'uuid' },
            status: { type: 'string', example: 'in_progress' },
            progress: { type: 'number', example: 65, description: '진행률 (%)' },
            errorMessage: { type: 'string', nullable: true },
            startedAt: { type: 'string', format: 'date-time' },
            completedAt: { type: 'string', format: 'date-time', nullable: true },
          },
        },
      },
    },
  })
  async getUpdateStatus(@Param('updateId') updateId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/firmwares/updates/${updateId}`,
      'GET',
    );
  }

  @Get('firmwares/devices/:deviceId/update-history')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 업데이트')
  @ApiOperation({
    summary: '디바이스 펌웨어 업데이트 이력',
    description: `특정 디바이스의 펌웨어 업데이트 이력을 조회합니다.

**제공 정보:**
- 과거 업데이트 기록
- 성공/실패 이력
- 버전 변경 이력

**활용:**
- 문제 추적
- 업데이트 패턴 분석`,
  })
  @ApiParam({ name: 'deviceId', type: String, description: '디바이스 ID (UUID)' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: '조회할 최대 개수 (기본값: 10)',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: '업데이트 이력 조회 성공',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              fromVersion: { type: 'string' },
              toVersion: { type: 'string' },
              status: { type: 'string' },
              startedAt: { type: 'string', format: 'date-time' },
              completedAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        total: { type: 'number' },
      },
    },
  })
  async getDeviceUpdateHistory(
    @Param('deviceId') deviceId: string,
    @Headers() headers: any,
    @Query('limit') limit?: number,
  ) {
    const queryParams = new URLSearchParams();
    if (limit) queryParams.append('limit', limit.toString());

    const queryString = queryParams.toString();
    const url = queryString
      ? `/camera/firmwares/devices/${deviceId}/update-history?${queryString}`
      : `/camera/firmwares/devices/${deviceId}/update-history`;

    return this.gatewayService.proxyRequest('camera', url, 'GET', null, headers);
  }

  @Post('firmwares/updates/:updateId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiTags('Camera - 펌웨어 업데이트')
  @ApiOperation({
    summary: '펌웨어 업데이트 취소',
    description: `진행 중인 펌웨어 업데이트를 취소합니다.

**취소 가능 상태:**
- pending (대기 중)
- downloading (다운로드 중)

**취소 불가 상태:**
- installing (설치 중) - 중단 시 디바이스 손상 위험
- completed (완료)
- failed (실패)`,
  })
  @ApiParam({ name: 'updateId', type: String, description: '업데이트 ID (UUID)' })
  @ApiResponse({ status: 200, description: '업데이트 취소 성공' })
  @ApiResponse({ status: 400, description: '취소할 수 없는 상태' })
  async cancelUpdate(@Param('updateId') updateId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/firmwares/updates/${updateId}/cancel`,
      'POST',
    );
  }

  @Post('firmwares/updates/:updateId/retry')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiTags('Camera - 펌웨어 업데이트')
  @ApiOperation({
    summary: '펌웨어 업데이트 재시도',
    description: `실패한 펌웨어 업데이트를 재시도합니다.

**재시도 조건:**
- 이전 상태가 failed인 경우만 가능
- 펌웨어 파일이 여전히 유효한 경우

**재시도 프로세스:**
- 새로운 업데이트 레코드 생성
- 처음부터 다시 시작`,
  })
  @ApiParam({ name: 'updateId', type: String, description: '업데이트 ID (UUID)' })
  @ApiResponse({ status: 202, description: '재시도 요청 접수' })
  @ApiResponse({ status: 400, description: '재시도할 수 없는 상태' })
  async retryUpdate(@Param('updateId') updateId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/firmwares/updates/${updateId}/retry`,
      'POST',
    );
  }

  @Post('firmwares/updates/:updateId/rollback')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiTags('Camera - 펌웨어 업데이트')
  @ApiOperation({
    summary: '펌웨어 롤백',
    description: `펌웨어를 이전 버전으로 롤백합니다.

**롤백 시나리오:**
- 업데이트 후 문제 발생
- 새 버전 호환성 이슈
- 기능 저하

**주의사항:**
- 이전 버전으로만 롤백 가능
- 데이터 손실 가능성
- 재부팅 필요`,
  })
  @ApiParam({ name: 'updateId', type: String, description: '업데이트 ID (UUID)' })
  @ApiResponse({
    status: 202,
    description: '롤백 요청 접수',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Rollback initiated' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            deviceId: { type: 'string', format: 'uuid' },
            fromVersion: { type: 'string' },
            toVersion: { type: 'string' },
            status: { type: 'string', example: 'pending' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: '롤백할 수 없는 상태' })
  async rollbackUpdate(@Param('updateId') updateId: string) {
    return this.gatewayService.proxyRequest(
      'camera',
      `/camera/firmwares/updates/${updateId}/rollback`,
      'POST',
    );
  }
}
