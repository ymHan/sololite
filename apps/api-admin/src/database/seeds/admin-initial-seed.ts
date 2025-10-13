import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

/**
 * Admin Service 초기 시드 데이터 (RBAC 모델)
 * - Roles 생성
 * - Permissions 생성
 * - Super Admin 계정 생성 (admins 테이블)
 * - 기본 시스템 설정 생성
 */
export class AdminInitialSeed {
  /**
   * 초기 데이터 생성
   */
  public async run(dataSource: DataSource): Promise<void> {
    console.log('🌱 Starting Admin Service seed data (RBAC Model)...');

    // 1. Roles 생성
    await this.createRoles(dataSource);

    // 2. Permissions 생성
    await this.createPermissions(dataSource);

    // 3. Role-Permission 매핑
    await this.mapRolePermissions(dataSource);

    // 4. Super Admin 계정 생성
    await this.createSuperAdmin(dataSource);

    // 5. 기본 시스템 설정 생성
    await this.createSystemConfigs(dataSource);

    console.log('✅ Admin Service seed data completed!');
  }

  /**
   * Roles 생성
   */
  private async createRoles(dataSource: DataSource): Promise<void> {
    const queryRunner = dataSource.createQueryRunner();

    const roles = [
      {
        code: 'SUPER_ADMIN',
        name: 'Super Administrator',
        description: '시스템 모든 권한',
        is_system_role: true,
        priority: 100,
      },
      {
        code: 'ADMIN',
        name: 'Administrator',
        description: '관리자 권한',
        is_system_role: true,
        priority: 80,
      },
      {
        code: 'MODERATOR',
        name: 'Moderator',
        description: '중간 관리자 권한',
        is_system_role: true,
        priority: 50,
      },
      {
        code: 'VIEWER',
        name: 'Viewer',
        description: '읽기 전용 권한',
        is_system_role: true,
        priority: 10,
      },
    ];

    for (const roleData of roles) {
      const existing = await queryRunner.manager.query(
        'SELECT id FROM admin.roles WHERE code = $1',
        [roleData.code],
      );

      if (existing.length === 0) {
        await queryRunner.manager.query(
          `INSERT INTO admin.roles (code, name, description, is_system_role, priority, created_at, updated_at) 
           VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
          [
            roleData.code,
            roleData.name,
            roleData.description,
            roleData.is_system_role,
            roleData.priority,
          ],
        );
        console.log(`✅ Role created: ${roleData.code}`);
      }
    }
  }

  /**
   * Permissions 생성
   */
  private async createPermissions(dataSource: DataSource): Promise<void> {
    const queryRunner = dataSource.createQueryRunner();

    const permissions = [
      // Admin 권한
      { code: 'admin.create', name: '관리자 생성', category: 'admin' },
      { code: 'admin.read', name: '관리자 조회', category: 'admin' },
      { code: 'admin.update', name: '관리자 수정', category: 'admin' },
      { code: 'admin.delete', name: '관리자 삭제', category: 'admin' },

      // User 권한
      { code: 'users.create', name: '사용자 생성', category: 'users' },
      { code: 'users.read', name: '사용자 조회', category: 'users' },
      { code: 'users.update', name: '사용자 수정', category: 'users' },
      { code: 'users.delete', name: '사용자 삭제', category: 'users' },

      // Config 권한
      { code: 'config.create', name: '설정 생성', category: 'config' },
      { code: 'config.read', name: '설정 조회', category: 'config' },
      { code: 'config.update', name: '설정 수정', category: 'config' },
      { code: 'config.delete', name: '설정 삭제', category: 'config' },

      // Partner 권한
      { code: 'partner.create', name: '파트너 생성', category: 'partner' },
      { code: 'partner.read', name: '파트너 조회', category: 'partner' },
      { code: 'partner.update', name: '파트너 수정', category: 'partner' },
      { code: 'partner.delete', name: '파트너 삭제', category: 'partner' },
      { code: 'partner.approve', name: '파트너 승인', category: 'partner' },

      // Camera 권한
      { code: 'camera.create', name: '카메라 생성', category: 'camera' },
      { code: 'camera.read', name: '카메라 조회', category: 'camera' },
      { code: 'camera.update', name: '카메라 수정', category: 'camera' },
      { code: 'camera.delete', name: '카메라 삭제', category: 'camera' },
      { code: 'camera.control', name: '카메라 제어', category: 'camera' },

      // System 권한
      { code: 'system.read', name: '시스템 조회', category: 'system' },
      { code: 'system.update', name: '시스템 수정', category: 'system' },
      { code: 'system.restart', name: '시스템 재시작', category: 'system' },
      { code: 'system.backup', name: '시스템 백업', category: 'system' },

      // Audit 권한
      { code: 'audit.read', name: '감사 로그 조회', category: 'audit' },
    ];

    for (const permData of permissions) {
      const existing = await queryRunner.manager.query(
        'SELECT id FROM admin.permissions WHERE code = $1',
        [permData.code],
      );

      if (existing.length === 0) {
        await queryRunner.manager.query(
          `INSERT INTO admin.permissions (code, name, category, is_system_permission, created_at, updated_at) 
           VALUES ($1, $2, $3, true, NOW(), NOW())`,
          [permData.code, permData.name, permData.category],
        );
        console.log(`✅ Permission created: ${permData.code}`);
      }
    }
  }

  /**
   * Role-Permission 매핑
   */
  private async mapRolePermissions(dataSource: DataSource): Promise<void> {
    const queryRunner = dataSource.createQueryRunner();

    // SUPER_ADMIN: 모든 권한
    const superAdminRole = await queryRunner.manager.query(
      'SELECT id FROM admin.roles WHERE code = $1',
      ['SUPER_ADMIN'],
    );

    if (superAdminRole.length > 0) {
      const allPermissions = await queryRunner.manager.query('SELECT id FROM admin.permissions');

      for (const perm of allPermissions) {
        const existing = await queryRunner.manager.query(
          'SELECT id FROM admin.role_permissions WHERE role_id = $1 AND permission_id = $2',
          [superAdminRole[0].id, perm.id],
        );

        if (existing.length === 0) {
          await queryRunner.manager.query(
            'INSERT INTO admin.role_permissions (role_id, permission_id, created_at) VALUES ($1, $2, NOW())',
            [superAdminRole[0].id, perm.id],
          );
        }
      }
      console.log('✅ SUPER_ADMIN role mapped to all permissions');
    }

    // ADMIN: 대부분의 권한 (system 제외)
    const adminRole = await queryRunner.manager.query(
      'SELECT id FROM admin.roles WHERE code = $1',
      ['ADMIN'],
    );

    if (adminRole.length > 0) {
      const adminPerms = await queryRunner.manager.query(
        "SELECT id FROM admin.permissions WHERE category != 'system' OR code = 'system.read'",
      );

      for (const perm of adminPerms) {
        const existing = await queryRunner.manager.query(
          'SELECT id FROM admin.role_permissions WHERE role_id = $1 AND permission_id = $2',
          [adminRole[0].id, perm.id],
        );

        if (existing.length === 0) {
          await queryRunner.manager.query(
            'INSERT INTO admin.role_permissions (role_id, permission_id, created_at) VALUES ($1, $2, NOW())',
            [adminRole[0].id, perm.id],
          );
        }
      }
      console.log('✅ ADMIN role mapped to permissions');
    }

    // VIEWER: 읽기 권한만
    const viewerRole = await queryRunner.manager.query(
      'SELECT id FROM admin.roles WHERE code = $1',
      ['VIEWER'],
    );

    if (viewerRole.length > 0) {
      const viewerPerms = await queryRunner.manager.query(
        "SELECT id FROM admin.permissions WHERE code LIKE '%.read'",
      );

      for (const perm of viewerPerms) {
        const existing = await queryRunner.manager.query(
          'SELECT id FROM admin.role_permissions WHERE role_id = $1 AND permission_id = $2',
          [viewerRole[0].id, perm.id],
        );

        if (existing.length === 0) {
          await queryRunner.manager.query(
            'INSERT INTO admin.role_permissions (role_id, permission_id, created_at) VALUES ($1, $2, NOW())',
            [viewerRole[0].id, perm.id],
          );
        }
      }
      console.log('✅ VIEWER role mapped to read permissions');
    }
  }

  /**
   * Super Admin 계정 생성 (admins 테이블)
   */
  private async createSuperAdmin(dataSource: DataSource): Promise<void> {
    const queryRunner = dataSource.createQueryRunner();

    // 기존 Super Admin 확인
    const existingAdmin = await queryRunner.manager.query(
      'SELECT id FROM admin.admins WHERE email = $1',
      ['ymhan@hogak.co.kr'],
    );

    if (existingAdmin.length > 0) {
      console.log('⚠️  Super Admin already exists, skipping...');
      return;
    }

    // 비밀번호 해시
    const hashedPassword = await bcrypt.hash('kscore24!@', 10);

    // Super Admin 계정 생성
    const result = await queryRunner.manager.query(
      `INSERT INTO admin.admins (
        email, display_name, status, password_hash, password_algo,
        is_super_admin, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING id`,
      ['ymhan@hogak.co.kr', 'Super Admin', 'active', hashedPassword, 'bcrypt', true],
    );

    const adminId = result[0].id;

    // SUPER_ADMIN 역할 할당
    const superAdminRole = await queryRunner.manager.query(
      'SELECT id FROM admin.roles WHERE code = $1',
      ['SUPER_ADMIN'],
    );

    if (superAdminRole.length > 0) {
      await queryRunner.manager.query(
        'INSERT INTO admin.admin_roles (admin_id, role_id, created_at) VALUES ($1, $2, NOW())',
        [adminId, superAdminRole[0].id],
      );
    }

    console.log('✅ Super Admin created:');
    console.log(`   Email: ymhan@hogak.co.kr`);
    console.log(`   Display Name: Super Admin`);
    console.log(`   Password: kscore24!@`);
    console.log(`   Role: SUPER_ADMIN`);
    console.log(`   🔒 IMPORTANT: Change this password immediately after first login!`);
  }

  /**
   * 기본 시스템 설정 생성
   */
  private async createSystemConfigs(dataSource: DataSource): Promise<void> {
    const queryRunner = dataSource.createQueryRunner();

    const defaultConfigs = [
      // 시스템 설정
      {
        configKey: 'system.name',
        configValue: 'SoloLite API System',
        valueType: 'string' as const,
        category: 'system',
        description: '시스템 이름',
      },
      {
        configKey: 'system.version',
        configValue: '1.0.0',
        valueType: 'string' as const,
        category: 'system',
        description: '시스템 버전',
      },
      {
        configKey: 'system.maintenance_mode',
        configValue: 'false',
        valueType: 'boolean' as const,
        category: 'system',
        description: '유지보수 모드',
      },

      // 보안 설정
      {
        configKey: 'security.password_min_length',
        configValue: '8',
        valueType: 'number' as const,
        category: 'security',
        description: '최소 비밀번호 길이',
      },
      {
        configKey: 'security.password_require_special_char',
        configValue: 'true',
        valueType: 'boolean' as const,
        category: 'security',
        description: '특수문자 필수 여부',
      },
      {
        configKey: 'security.session_timeout',
        configValue: '3600',
        valueType: 'number' as const,
        category: 'security',
        description: '세션 타임아웃 (초)',
      },
      {
        configKey: 'security.max_login_attempts',
        configValue: '5',
        valueType: 'number' as const,
        category: 'security',
        description: '최대 로그인 시도 횟수',
      },

      // API 설정
      {
        configKey: 'api.rate_limit_enabled',
        configValue: 'true',
        valueType: 'boolean' as const,
        category: 'api',
        description: 'Rate Limiting 활성화',
      },
      {
        configKey: 'api.rate_limit_per_hour',
        configValue: '1000',
        valueType: 'number' as const,
        category: 'api',
        description: '시간당 API 호출 제한',
      },
      {
        configKey: 'api.default_page_size',
        configValue: '10',
        valueType: 'number' as const,
        category: 'api',
        description: '기본 페이지 크기',
      },
      {
        configKey: 'api.max_page_size',
        configValue: '100',
        valueType: 'number' as const,
        category: 'api',
        description: '최대 페이지 크기',
      },

      // 이메일 설정
      {
        configKey: 'email.enabled',
        configValue: 'false',
        valueType: 'boolean' as const,
        category: 'email',
        description: '이메일 알림 활성화',
      },
      {
        configKey: 'email.from_address',
        configValue: 'noreply@sololite.com',
        valueType: 'string' as const,
        category: 'email',
        description: '발신 이메일 주소',
      },

      // 파트너 설정
      {
        configKey: 'partner.auto_approve',
        configValue: 'false',
        valueType: 'boolean' as const,
        category: 'partner',
        description: '파트너 자동 승인',
      },
      {
        configKey: 'partner.default_quota',
        configValue: '{"api_calls_per_day": 10000, "bandwidth_per_month_gb": 100}',
        valueType: 'json' as const,
        category: 'partner',
        description: '기본 파트너 할당량',
      },

      // 파일 업로드 설정
      {
        configKey: 'file.max_upload_size_mb',
        configValue: '100',
        valueType: 'number' as const,
        category: 'file',
        description: '최대 파일 업로드 크기 (MB)',
      },
      {
        configKey: 'file.allowed_extensions',
        configValue: '["jpg", "jpeg", "png", "pdf", "doc", "docx", "xls", "xlsx"]',
        valueType: 'json' as const,
        category: 'file',
        description: '허용된 파일 확장자',
      },

      // 모니터링 설정
      {
        configKey: 'monitoring.enabled',
        configValue: 'true',
        valueType: 'boolean' as const,
        category: 'monitoring',
        description: '모니터링 활성화',
      },
      {
        configKey: 'monitoring.log_retention_days',
        configValue: '90',
        valueType: 'number' as const,
        category: 'monitoring',
        description: '로그 보관 기간 (일)',
      },
    ];

    for (const configData of defaultConfigs) {
      const existing = await queryRunner.manager.query(
        'SELECT id FROM system.system_configs WHERE config_key = $1',
        [configData.configKey],
      );

      if (existing.length === 0) {
        await queryRunner.manager.query(
          `INSERT INTO system.system_configs (
            config_key, config_value, value_type, category, description, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
          [
            configData.configKey,
            configData.configValue,
            configData.valueType,
            configData.category,
            configData.description,
          ],
        );
        console.log(`✅ Config created: ${configData.configKey}`);
      }
    }
  }
}

/**
 * 시드 데이터 실행 함수
 */
export async function runAdminSeed(dataSource: DataSource): Promise<void> {
  const seed = new AdminInitialSeed();
  await seed.run(dataSource);
}
