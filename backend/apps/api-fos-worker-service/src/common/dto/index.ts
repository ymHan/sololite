/**
 * DTO (Data Transfer Object) 인덱스 파일
 * 
 * 이 파일은 모든 DTO 클래스들을 중앙에서 export하여
 * 다른 모듈에서 쉽게 import할 수 있도록 합니다.
 * 
 * 포함된 DTO들:
 * - Overlay Job DTOs: 오버레이 작업 관련 데이터 구조
 * - GStreamer DTOs: GStreamer 파이프라인 관련 데이터 구조
 */

// Overlay Job DTOs
export * from './overlay-job.dto';

// GStreamer DTOs
export * from './gstreamer.dto';
