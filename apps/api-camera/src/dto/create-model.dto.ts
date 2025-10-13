import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsArray,
  IsNotEmpty,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MountType } from '@libs/entities/camera-service';

/**
 * 마운트 타입 Enum
 * @see {@link MountType} Entity에서 정의된 enum 사용
 */
export { MountType };

/**
 * 카메라 모델 생성 DTO
 *
 * DB 스키마와 정확히 매핑되는 필드들을 정의합니다.
 * models 테이블의 필수 필드를 모두 포함합니다.
 */
export class CreateModelDto {
  /**
   * 제조사 (필수)
   * @example "Hikvision"
   */
  @ApiProperty({
    description: '카메라 제조사',
    example: 'Hikvision',
  })
  @IsString()
  @IsNotEmpty()
  vendor: string;

  /**
   * 제품군 (필수)
   * @example "IPC-HFW4841"
   */
  @ApiProperty({
    description: '제품군',
    example: 'IPC-HFW4841',
  })
  @IsString()
  @IsNotEmpty()
  family: string;

  /**
   * 모델 코드 (필수, UNIQUE)
   * @example "DH-IPC-HFW4841T-ZAS"
   */
  @ApiProperty({
    description: '모델 코드 (UNIQUE)',
    example: 'DH-IPC-HFW4841T-ZAS',
  })
  @IsString()
  @IsNotEmpty()
  modelCode: string;

  /**
   * 마운트 타입 (필수)
   * @example "bullet"
   */
  @ApiProperty({
    description: '마운트 타입',
    enum: MountType,
    example: 'bullet',
  })
  @IsEnum(MountType)
  mount: MountType;

  /**
   * 센서 크기 (인치, 필수)
   * @example 1.75
   */
  @ApiProperty({
    description: '센서 크기 (인치)',
    example: 1.75,
  })
  @IsNumber()
  @Min(0)
  sensorInches: number;

  /**
   * 최대 해상도 (필수)
   * @example "3840x2160"
   */
  @ApiProperty({
    description: '최대 해상도',
    example: '3840x2160',
  })
  @IsString()
  @IsNotEmpty()
  maxResolution: string;

  /**
   * 최대 FPS - 메인 스트림 (필수)
   * @example 30
   */
  @ApiProperty({
    description: '최대 FPS (메인 스트림)',
    example: 30,
  })
  @IsNumber()
  @Min(1)
  maxFpsMain: number;

  /**
   * 가변 초점 범위 (선택)
   * @example "2.8-12mm"
   */
  @ApiPropertyOptional({
    description: '가변 초점 범위',
    example: '2.8-12mm',
  })
  @IsString()
  @IsOptional()
  varifocalRange?: string;

  /**
   * 최대 조리개 (선택)
   * @example "F1.4"
   */
  @ApiPropertyOptional({
    description: '최대 조리개',
    example: 'F1.4',
  })
  @IsString()
  @IsOptional()
  apertureMax?: string;

  /**
   * 적외선 거리 (미터, 선택)
   * @example 30
   */
  @ApiPropertyOptional({
    description: '적외선 거리 (미터)',
    example: 30,
  })
  @IsNumber()
  @IsOptional()
  irDistanceM?: number;

  /**
   * WDR (dB, 선택)
   * @example 120
   */
  @ApiPropertyOptional({
    description: 'WDR (dB)',
    example: 120,
  })
  @IsNumber()
  @IsOptional()
  wdrDb?: number;

  /**
   * 오디오 입출력 (선택)
   * @example "1/1"
   */
  @ApiPropertyOptional({
    description: '오디오 입출력',
    example: '1/1',
  })
  @IsString()
  @IsOptional()
  audioInOut?: string;

  /**
   * 알람 입출력 (선택)
   * @example "2/2"
   */
  @ApiPropertyOptional({
    description: '알람 입출력',
    example: '2/2',
  })
  @IsString()
  @IsOptional()
  alarmInOut?: string;

  /**
   * 최대 SD 카드 용량 (GB, 선택)
   * @example 256
   */
  @ApiPropertyOptional({
    description: '최대 SD 카드 용량 (GB)',
    example: 256,
  })
  @IsNumber()
  @IsOptional()
  sdMaxGb?: number;

  /**
   * 방수 등급 (선택)
   * @example "IP67"
   */
  @ApiPropertyOptional({
    description: '방수 등급',
    example: 'IP67',
  })
  @IsString()
  @IsOptional()
  protectionIp?: string;

  /**
   * 충격 방지 등급 (선택)
   * @example "IK10"
   */
  @ApiPropertyOptional({
    description: '충격 방지 등급',
    example: 'IK10',
  })
  @IsString()
  @IsOptional()
  protectionIk?: string;

  /**
   * PoE 지원 여부 (선택)
   * @example true
   */
  @ApiPropertyOptional({
    description: 'PoE 지원 여부',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  poe?: boolean;

  /**
   * 12V DC 전원 지원 여부 (선택)
   * @example false
   */
  @ApiPropertyOptional({
    description: '12V DC 전원 지원 여부',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  power12vdc?: boolean;

  /**
   * 지원 코덱 목록 (선택)
   * @example ["H.264", "H.265"]
   */
  @ApiPropertyOptional({
    description: '지원 코덱 목록',
    type: [String],
    example: ['H.264', 'H.265'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  codecSupport?: string[];

  /**
   * ONVIF 프로필 (선택)
   * @example ["S", "T"]
   */
  @ApiPropertyOptional({
    description: 'ONVIF 프로필',
    type: [String],
    example: ['S', 'T'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  onvifProfiles?: string[];

  /**
   * 지원 프로토콜 (선택)
   * @example ["RTSP", "ONVIF"]
   */
  @ApiPropertyOptional({
    description: '지원 프로토콜',
    type: [String],
    example: ['RTSP', 'ONVIF'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  protocols?: string[];

  /**
   * 작동 온도 범위 (선택)
   * @example "-30°C ~ 60°C"
   */
  @ApiPropertyOptional({
    description: '작동 온도 범위',
    example: '-30°C ~ 60°C',
  })
  @IsString()
  @IsOptional()
  operatingTemp?: string;

  /**
   * 총 대역폭 (Mbps, 선택)
   * @example 100
   */
  @ApiPropertyOptional({
    description: '총 대역폭 (Mbps)',
    example: 100,
  })
  @IsNumber()
  @IsOptional()
  totalBwMbps?: number;
}
