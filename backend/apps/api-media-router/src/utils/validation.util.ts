import { BadRequestException } from '@nestjs/common';
import { GetStreamUrlDto, GetIngestUrlDto, GetPlaybackUrlDto } from '../dto/media-router.dto';

export class ValidationUtil {
  static validateStreamUrlDto(dto: GetStreamUrlDto): void {
    if (!dto.partner_id || typeof dto.partner_id !== 'string') {
      throw new BadRequestException('partner_id is required and must be a string');
    }

    if (!dto.app || typeof dto.app !== 'string') {
      throw new BadRequestException('app is required and must be a string');
    }

    if (!dto.stream_key || typeof dto.stream_key !== 'string') {
      throw new BadRequestException('stream_key is required and must be a string');
    }

    if (!dto.protocol) {
      throw new BadRequestException('protocol is required');
    }

    if (!dto.stream_type) {
      throw new BadRequestException('stream_type is required');
    }

    if (dto.max_age_sec && (dto.max_age_sec < 1 || dto.max_age_sec > 86400)) {
      throw new BadRequestException('max_age_sec must be between 1 and 86400 seconds');
    }
  }

  static validateIngestUrlDto(dto: GetIngestUrlDto): void {
    if (!dto.partner_id || typeof dto.partner_id !== 'string') {
      throw new BadRequestException('partner_id is required and must be a string');
    }

    if (!dto.app || typeof dto.app !== 'string') {
      throw new BadRequestException('app is required and must be a string');
    }

    if (!dto.stream_key || typeof dto.stream_key !== 'string') {
      throw new BadRequestException('stream_key is required and must be a string');
    }

    if (!dto.protocol) {
      throw new BadRequestException('protocol is required');
    }

    if (dto.max_age_sec && (dto.max_age_sec < 1 || dto.max_age_sec > 86400)) {
      throw new BadRequestException('max_age_sec must be between 1 and 86400 seconds');
    }
  }

  static validatePlaybackUrlDto(dto: GetPlaybackUrlDto): void {
    if (!dto.partner_id || typeof dto.partner_id !== 'string') {
      throw new BadRequestException('partner_id is required and must be a string');
    }

    if (!dto.app || typeof dto.app !== 'string') {
      throw new BadRequestException('app is required and must be a string');
    }

    if (!dto.stream_key || typeof dto.stream_key !== 'string') {
      throw new BadRequestException('stream_key is required and must be a string');
    }

    if (!dto.protocol) {
      throw new BadRequestException('protocol is required');
    }

    if (dto.max_age_sec && (dto.max_age_sec < 1 || dto.max_age_sec > 86400)) {
      throw new BadRequestException('max_age_sec must be between 1 and 86400 seconds');
    }
  }
}
