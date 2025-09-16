import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { PartnerPermission } from '@libs/entities/partner-service';
import {
  SetPartnerPermissionDto,
  GetPartnerPermissionsDto,
  DeletePartnerPermissionDto,
  SetMultiplePermissionsDto,
} from '../dto/partner-permission.dto';
import { PartnerAuditLogService } from './partner-audit-log.service';

/**
 * Partner Permission Service
 *
 * @description
 * - 파트너 권한 관리 서비스
 * - 파트너별 세부 권한 관리
 * - 완전한 MSA 아키텍처를 위한 독립적인 서비스 구조
 */
@Injectable()
export class PartnerPermissionService {
  constructor(
    @InjectRepository(PartnerPermission)
    private readonly partnerPermissionRepository: Repository<PartnerPermission>,
    private readonly auditLogService: PartnerAuditLogService,
  ) {}

  /**
   * 파트너 권한 설정
   * @param setPartnerPermissionDto - 파트너 권한 DTO
   * @returns 권한 정보
   */
  async setPermission(
    setPartnerPermissionDto: SetPartnerPermissionDto,
  ): Promise<PartnerPermission> {
    const { partner_id, permission_key, is_granted } = setPartnerPermissionDto;

    // 기존 권한 조회
    const existingPermission = await this.partnerPermissionRepository.findOne({
      where: { partner_id, permission_key, deleted_at: IsNull() },
    });

    if (existingPermission) {
      // 기존 권한 업데이트
      const oldValue = existingPermission.is_granted;
      existingPermission.is_granted = is_granted;

      const updatedPermission = await this.partnerPermissionRepository.save(existingPermission);

      // 감사 로그 기록
      await this.auditLogService.create({
        partner_id,
        action: 'permission_updated',
        old_values: { [permission_key]: oldValue },
        new_values: { [permission_key]: is_granted },
      });

      return updatedPermission;
    } else {
      // 새 권한 생성
      const newPermission = this.partnerPermissionRepository.create({
        partner_id,
        permission_key,
        is_granted,
      });

      const savedPermission = await this.partnerPermissionRepository.save(newPermission);

      // 감사 로그 기록
      await this.auditLogService.create({
        partner_id,
        action: 'permission_created',
        new_values: { [permission_key]: is_granted },
      });

      return savedPermission;
    }
  }

  /**
   * 파트너 권한 조회
   * @param getPartnerPermissionsDto - 파트너 권한 조회 DTO
   * @returns 권한 목록
   */
  async getPermissions(
    getPartnerPermissionsDto: GetPartnerPermissionsDto,
  ): Promise<PartnerPermission[]> {
    const { partner_id } = getPartnerPermissionsDto;

    const permissions = await this.partnerPermissionRepository.find({
      where: { partner_id, deleted_at: IsNull() },
      order: { permission_key: 'ASC' },
    });

    return permissions;
  }

  /**
   * 특정 권한 조회
   * @param partnerId - 파트너 ID
   * @param permissionKey - 권한 키
   * @returns 권한 정보
   */
  async getPermission(partnerId: string, permissionKey: string): Promise<PartnerPermission> {
    const permission = await this.partnerPermissionRepository.findOne({
      where: { partner_id: partnerId, permission_key: permissionKey, deleted_at: IsNull() },
    });

    if (!permission) {
      throw new NotFoundException(`권한 '${permissionKey}'를 찾을 수 없습니다.`);
    }

    return permission;
  }

  /**
   * 파트너 권한 삭제
   * @param deletePartnerPermissionDto - 파트너 권한 삭제 DTO
   */
  async deletePermission(deletePartnerPermissionDto: DeletePartnerPermissionDto): Promise<void> {
    const { partner_id, permission_key } = deletePartnerPermissionDto;

    const permission = await this.getPermission(partner_id, permission_key);

    // 변경 전 값 저장
    const oldValue = permission.is_granted;

    // Soft Delete 실행
    await this.partnerPermissionRepository.softDelete(permission.id);

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id,
      action: 'permission_deleted',
      old_values: { [permission_key]: oldValue },
      new_values: { [permission_key]: null },
    });
  }

  /**
   * 여러 권한을 한 번에 설정
   * @param setMultiplePermissionsDto - 여러 권한 설정 DTO
   * @returns 설정된 권한 목록
   */
  async setMultiplePermissions(
    setMultiplePermissionsDto: SetMultiplePermissionsDto,
  ): Promise<PartnerPermission[]> {
    const { partner_id, permission_keys, default_granted } = setMultiplePermissionsDto;

    const results: PartnerPermission[] = [];

    for (const permissionKey of permission_keys) {
      const permission = await this.setPermission({
        partner_id,
        permission_key: permissionKey,
        is_granted: default_granted ?? true,
      });
      results.push(permission);
    }

    return results;
  }

  /**
   * 권한 확인
   * @param partnerId - 파트너 ID
   * @param permissionKey - 권한 키
   * @returns 권한 허용 여부
   */
  async checkPermission(partnerId: string, permissionKey: string): Promise<boolean> {
    try {
      const permission = await this.getPermission(partnerId, permissionKey);
      return permission.isGranted();
    } catch {
      return false; // 권한이 없으면 거부
    }
  }

  /**
   * 여러 권한 확인
   * @param partnerId - 파트너 ID
   * @param permissionKeys - 권한 키 목록
   * @returns 권한 허용 여부 (모든 권한이 허용되어야 true)
   */
  async checkAllPermissions(partnerId: string, permissionKeys: string[]): Promise<boolean> {
    const results = await Promise.all(
      permissionKeys.map((key) => this.checkPermission(partnerId, key)),
    );
    return results.every((result) => result);
  }

  /**
   * 여러 권한 중 하나라도 허용되는지 확인
   * @param partnerId - 파트너 ID
   * @param permissionKeys - 권한 키 목록
   * @returns 권한 허용 여부 (하나라도 허용되면 true)
   */
  async checkAnyPermission(partnerId: string, permissionKeys: string[]): Promise<boolean> {
    const results = await Promise.all(
      permissionKeys.map((key) => this.checkPermission(partnerId, key)),
    );
    return results.some((result) => result);
  }

  /**
   * 패턴 기반 권한 확인
   * @param partnerId - 파트너 ID
   * @param pattern - 권한 패턴 (와일드카드 지원)
   * @returns 매칭되는 권한 목록
   */
  async checkPermissionsByPattern(
    partnerId: string,
    pattern: string,
  ): Promise<PartnerPermission[]> {
    const permissions = await this.getPermissions({ partner_id: partnerId });

    return permissions.filter((permission) => permission.matchesPattern(pattern));
  }

  /**
   * 서비스별 권한 확인
   * @param partnerId - 파트너 ID
   * @param service - 서비스명
   * @returns 서비스 관련 권한 목록
   */
  async getPermissionsByService(partnerId: string, service: string): Promise<PartnerPermission[]> {
    const permissions = await this.getPermissions({ partner_id: partnerId });

    return permissions.filter((permission) => permission.isRelatedToService(service));
  }

  /**
   * 액션별 권한 확인
   * @param partnerId - 파트너 ID
   * @param action - 액션명
   * @returns 액션 관련 권한 목록
   */
  async getPermissionsByAction(partnerId: string, action: string): Promise<PartnerPermission[]> {
    const permissions = await this.getPermissions({ partner_id: partnerId });

    return permissions.filter((permission) => permission.isRelatedToAction(action));
  }

  /**
   * 기본 권한으로 초기화
   * @param partnerId - 파트너 ID
   * @returns 초기화된 권한 목록
   */
  async initializeDefaultPermissions(partnerId: string): Promise<PartnerPermission[]> {
    const defaultPermissions = [
      'video.upload',
      'video.download',
      'video.delete',
      'clip.create',
      'clip.download',
      'clip.delete',
      'thumbnail.generate',
      'thumbnail.download',
      'api.read',
      'api.write',
    ];

    return this.setMultiplePermissions({
      partner_id: partnerId,
      permission_keys: defaultPermissions,
      default_granted: true,
    });
  }

  /**
   * 권한 그룹 설정
   * @param partnerId - 파트너 ID
   * @param groupName - 그룹명
   * @param permissions - 권한 목록
   * @param granted - 권한 부여 여부
   * @returns 설정된 권한 목록
   */
  async setPermissionGroup(
    partnerId: string,
    groupName: string,
    permissions: string[],
    granted: boolean,
  ): Promise<PartnerPermission[]> {
    const results: PartnerPermission[] = [];

    for (const permission of permissions) {
      const result = await this.setPermission({
        partner_id: partnerId,
        permission_key: permission,
        is_granted: granted,
      });
      results.push(result);
    }

    // 감사 로그 기록
    await this.auditLogService.create({
      partner_id: partnerId,
      action: 'permission_group_set',
      new_values: {
        group: groupName,
        permissions: permissions,
        granted,
      },
    });

    return results;
  }

  /**
   * 권한 통계 조회
   * @param partnerId - 파트너 ID
   * @returns 권한 통계
   */
  async getPermissionStatistics(partnerId: string): Promise<{
    total: number;
    granted: number;
    denied: number;
    byService: Record<string, number>;
    byAction: Record<string, number>;
  }> {
    const permissions = await this.getPermissions({ partner_id: partnerId });

    const byService: Record<string, number> = {};
    const byAction: Record<string, number> = {};
    let granted = 0;
    let denied = 0;

    permissions.forEach((permission) => {
      if (permission.is_granted) {
        granted++;
      } else {
        denied++;
      }

      const service = permission.getService();
      const action = permission.getAction();

      byService[service] = (byService[service] || 0) + 1;
      byAction[action] = (byAction[action] || 0) + 1;
    });

    return {
      total: permissions.length,
      granted,
      denied,
      byService,
      byAction,
    };
  }

  /**
   * 권한 백업
   * @param partnerId - 파트너 ID
   * @returns 백업된 권한 데이터
   */
  async backupPermissions(partnerId: string): Promise<Record<string, boolean>> {
    const permissions = await this.getPermissions({ partner_id: partnerId });

    const backup: Record<string, boolean> = {};
    permissions.forEach((permission) => {
      backup[permission.permission_key] = permission.is_granted;
    });

    return backup;
  }

  /**
   * 권한 복원
   * @param partnerId - 파트너 ID
   * @param backup - 복원할 권한 데이터
   * @returns 복원된 권한 목록
   */
  async restorePermissions(
    partnerId: string,
    backup: Record<string, boolean>,
  ): Promise<PartnerPermission[]> {
    const results: PartnerPermission[] = [];

    for (const [key, granted] of Object.entries(backup)) {
      const permission = await this.setPermission({
        partner_id: partnerId,
        permission_key: key,
        is_granted: granted,
      });
      results.push(permission);
    }

    return results;
  }
}
