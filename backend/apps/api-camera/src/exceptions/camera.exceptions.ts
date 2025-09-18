import { HttpException, HttpStatus } from '@nestjs/common';

export class DeviceNotFoundException extends HttpException {
  constructor(deviceId: string) {
    super(`Device with ID ${deviceId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class DeviceAlreadyExistsException extends HttpException {
  constructor(serialNumber: string) {
    super(`Device with serial number ${serialNumber} already exists`, HttpStatus.CONFLICT);
  }
}

export class ModelNotFoundException extends HttpException {
  constructor(modelCode: string) {
    super(`Model with code ${modelCode} not found`, HttpStatus.NOT_FOUND);
  }
}

export class ModelAlreadyExistsException extends HttpException {
  constructor(modelCode: string) {
    super(`Model with code ${modelCode} already exists`, HttpStatus.CONFLICT);
  }
}

export class StreamProfileNotFoundException extends HttpException {
  constructor(profileId: string) {
    super(`Stream profile with ID ${profileId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class StreamProfileAlreadyExistsException extends HttpException {
  constructor(deviceId: string, role: string) {
    super(`Stream profile with role ${role} already exists for device ${deviceId}`, HttpStatus.CONFLICT);
  }
}

export class NetworkInterfaceNotFoundException extends HttpException {
  constructor(interfaceId: string) {
    super(`Network interface with ID ${interfaceId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class NetworkInterfaceAlreadyExistsException extends HttpException {
  constructor(deviceId: string, name: string) {
    super(`Network interface ${name} already exists for device ${deviceId}`, HttpStatus.CONFLICT);
  }
}

export class PublishTargetNotFoundException extends HttpException {
  constructor(targetId: string) {
    super(`Publish target with ID ${targetId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class PublishTargetAlreadyExistsException extends HttpException {
  constructor(deviceId: string, name: string) {
    super(`Publish target ${name} already exists for device ${deviceId}`, HttpStatus.CONFLICT);
  }
}

export class FirmwareNotFoundException extends HttpException {
  constructor(firmwareId: string) {
    super(`Firmware with ID ${firmwareId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class FirmwareAlreadyExistsException extends HttpException {
  constructor(version: string) {
    super(`Firmware version ${version} already exists`, HttpStatus.CONFLICT);
  }
}

export class FirmwareIncompatibleException extends HttpException {
  constructor(firmwareVersion: string, modelCode: string) {
    super(`Firmware ${firmwareVersion} is not compatible with model ${modelCode}`, HttpStatus.BAD_REQUEST);
  }
}

export class HealthCheckNotFoundException extends HttpException {
  constructor(checkId: string) {
    super(`Health check with ID ${checkId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class AuditLogNotFoundException extends HttpException {
  constructor(logId: string) {
    super(`Audit log with ID ${logId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class InvalidStreamProfileException extends HttpException {
  constructor(reason: string) {
    super(`Invalid stream profile: ${reason}`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidNetworkConfigurationException extends HttpException {
  constructor(reason: string) {
    super(`Invalid network configuration: ${reason}`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidPublishTargetException extends HttpException {
  constructor(reason: string) {
    super(`Invalid publish target: ${reason}`, HttpStatus.BAD_REQUEST);
  }
}

export class DeviceOfflineException extends HttpException {
  constructor(deviceId: string) {
    super(`Device ${deviceId} is currently offline`, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class DeviceMaintenanceModeException extends HttpException {
  constructor(deviceId: string) {
    super(`Device ${deviceId} is in maintenance mode`, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class StreamProfileLimitExceededException extends HttpException {
  constructor(deviceId: string, maxProfiles: number) {
    super(`Device ${deviceId} has reached maximum stream profile limit (${maxProfiles})`, HttpStatus.BAD_REQUEST);
  }
}

export class NetworkInterfaceLimitExceededException extends HttpException {
  constructor(deviceId: string, maxInterfaces: number) {
    super(`Device ${deviceId} has reached maximum network interface limit (${maxInterfaces})`, HttpStatus.BAD_REQUEST);
  }
}

export class PublishTargetLimitExceededException extends HttpException {
  constructor(deviceId: string, maxTargets: number) {
    super(`Device ${deviceId} has reached maximum publish target limit (${maxTargets})`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidIpAddressException extends HttpException {
  constructor(ipAddress: string) {
    super(`Invalid IP address format: ${ipAddress}`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidPortException extends HttpException {
  constructor(port: number) {
    super(`Invalid port number: ${port}. Must be between 1 and 65535`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidResolutionException extends HttpException {
  constructor(resolution: string) {
    super(`Invalid resolution format: ${resolution}. Expected format: WIDTHxHEIGHT (e.g., 1920x1080)`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidFrameRateException extends HttpException {
  constructor(frameRate: number) {
    super(`Invalid frame rate: ${frameRate}. Must be between 1 and 60`, HttpStatus.BAD_REQUEST);
  }
}

export class InvalidBitrateException extends HttpException {
  constructor(bitrate: number) {
    super(`Invalid bitrate: ${bitrate}. Must be between 100 and 50000 kbps`, HttpStatus.BAD_REQUEST);
  }
}

export class UnsupportedCodecException extends HttpException {
  constructor(codec: string) {
    super(`Unsupported codec: ${codec}. Supported codecs: H.264, H.265, MJPEG`, HttpStatus.BAD_REQUEST);
  }
}

export class UnsupportedProtocolException extends HttpException {
  constructor(protocol: string) {
    super(`Unsupported protocol: ${protocol}. Supported protocols: RTMP, RTSP, SRT, RIST`, HttpStatus.BAD_REQUEST);
  }
}

export class BulkOperationException extends HttpException {
  constructor(successCount: number, errorCount: number, errors: string[]) {
    super(
      `Bulk operation completed with ${successCount} successes and ${errorCount} errors: ${errors.join(', ')}`,
      HttpStatus.PARTIAL_CONTENT,
    );
  }
}

export class ConfigurationValidationException extends HttpException {
  constructor(errors: string[]) {
    super(`Configuration validation failed: ${errors.join(', ')}`, HttpStatus.BAD_REQUEST);
  }
}

export class DeviceStatusException extends HttpException {
  constructor(deviceId: string, status: string) {
    super(`Device ${deviceId} is in ${status} status and cannot perform this operation`, HttpStatus.CONFLICT);
  }
}

export class PartnerNotFoundException extends HttpException {
  constructor(partnerId: string) {
    super(`Partner with ID ${partnerId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class InsufficientPermissionsException extends HttpException {
  constructor(operation: string) {
    super(`Insufficient permissions to perform ${operation}`, HttpStatus.FORBIDDEN);
  }
}

export class DeviceLimitExceededException extends HttpException {
  constructor(partnerId: string, maxDevices: number) {
    super(`Partner ${partnerId} has reached maximum device limit (${maxDevices})`, HttpStatus.BAD_REQUEST);
  }
}

export class FirmwareUpdateInProgressException extends HttpException {
  constructor(deviceId: string) {
    super(`Firmware update is already in progress for device ${deviceId}`, HttpStatus.CONFLICT);
  }
}

export class StreamNotActiveException extends HttpException {
  constructor(deviceId: string, profileId: string) {
    super(`Stream profile ${profileId} is not active for device ${deviceId}`, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class NetworkConnectivityException extends HttpException {
  constructor(deviceId: string, reason: string) {
    super(`Network connectivity issue for device ${deviceId}: ${reason}`, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class PerformanceThresholdExceededException extends HttpException {
  constructor(deviceId: string, metric: string, threshold: number, actual: number) {
    super(
      `Performance threshold exceeded for device ${deviceId}: ${metric} (${actual}) exceeds threshold (${threshold})`,
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class MaintenanceWindowConflictException extends HttpException {
  constructor(deviceId: string, scheduledTime: Date) {
    super(
      `Maintenance window conflict for device ${deviceId}. Next maintenance scheduled: ${scheduledTime.toISOString()}`,
      HttpStatus.CONFLICT,
    );
  }
}

export class AnalyticsDataUnavailableException extends HttpException {
  constructor(deviceId: string, period: string) {
    super(`Analytics data unavailable for device ${deviceId} for period: ${period}`, HttpStatus.NOT_FOUND);
  }
}

export class DeviceConfigurationIncompleteException extends HttpException {
  constructor(deviceId: string, missingComponents: string[]) {
    super(
      `Device configuration incomplete for ${deviceId}. Missing: ${missingComponents.join(', ')}`,
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class StreamProfileConflictException extends HttpException {
  constructor(deviceId: string, conflictingRoles: string[]) {
    super(
      `Stream profile conflict for device ${deviceId}. Conflicting roles: ${conflictingRoles.join(', ')}`,
      HttpStatus.CONFLICT,
    );
  }
}

export class NetworkInterfaceConflictException extends HttpException {
  constructor(deviceId: string, conflictingInterfaces: string[]) {
    super(
      `Network interface conflict for device ${deviceId}. Conflicting interfaces: ${conflictingInterfaces.join(', ')}`,
      HttpStatus.CONFLICT,
    );
  }
}

export class PublishTargetConflictException extends HttpException {
  constructor(deviceId: string, conflictingTargets: string[]) {
    super(
      `Publish target conflict for device ${deviceId}. Conflicting targets: ${conflictingTargets.join(', ')}`,
      HttpStatus.CONFLICT,
    );
  }
}

export class DeviceHealthCriticalException extends HttpException {
  constructor(deviceId: string, healthScore: number) {
    super(
      `Device ${deviceId} health is critical (score: ${healthScore}). Immediate attention required.`,
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class StreamQualityDegradedException extends HttpException {
  constructor(deviceId: string, quality: string) {
    super(`Stream quality degraded for device ${deviceId}: ${quality}`, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class FirmwareRollbackException extends HttpException {
  constructor(deviceId: string, reason: string) {
    super(`Firmware rollback failed for device ${deviceId}: ${reason}`, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

export class DeviceProvisioningException extends HttpException {
  constructor(deviceId: string, reason: string) {
    super(`Device provisioning failed for ${deviceId}: ${reason}`, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

export class StreamRecordingException extends HttpException {
  constructor(deviceId: string, reason: string) {
    super(`Stream recording failed for device ${deviceId}: ${reason}`, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

export class DeviceDiscoveryException extends HttpException {
  constructor(networkRange: string, reason: string) {
    super(`Device discovery failed for network ${networkRange}: ${reason}`, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

export class ConfigurationBackupException extends HttpException {
  constructor(deviceId: string, reason: string) {
    super(`Configuration backup failed for device ${deviceId}: ${reason}`, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

export class ConfigurationRestoreException extends HttpException {
  constructor(deviceId: string, reason: string) {
    super(`Configuration restore failed for device ${deviceId}: ${reason}`, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
