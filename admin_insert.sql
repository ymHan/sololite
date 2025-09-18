-- admin_service admins 테이블 INSERT 문
-- Solo Lite Admin Service

-- =====================================================================
-- 기본 관리자 계정 생성
-- =====================================================================

-- 1. 슈퍼 관리자 계정
INSERT INTO admins (
    email,
    display_name,
    password_hash,
    password_algo,
    is_super_admin,
    status
) VALUES (
    'admin@aisportstv.co.kr',
    '시스템 관리자',
    '$2b$10$S2gKloJt7GO8DTcXLO8ATe2.hHhIisF6Gn/RbQNp7hHB4cl9AGVTe',  -- admin123!
    'bcrypt',
    true,
    'active'
);

-- 2. 일반 관리자 계정
INSERT INTO admins (
    email,
    display_name,
    password_hash,
    password_algo,
    is_super_admin,
    status
) VALUES (
    'manager@aisportstv.co.kr',
    '운영 관리자',
    '$2b$10$S2gKloJt7GO8DTcXLO8ATe2.hHhIisF6Gn/RbQNp7hHB4cl9AGVTe',  -- admin123!
    'bcrypt',
    false,
    'active'
);

-- 3. 파트너 관리자 계정
INSERT INTO admins (
    email,
    display_name,
    password_hash,
    password_algo,
    is_super_admin,
    status
) VALUES (
    'partner@aisportstv.co.kr',
    '파트너 관리자',
    '$2b$10$S2gKloJt7GO8DTcXLO8ATe2.hHhIisF6Gn/RbQNp7hHB4cl9AGVTe',  -- admin123!
    'bcrypt',
    false,
    'active'
);

-- =====================================================================
-- 기본 역할 생성
-- =====================================================================

-- 슈퍼 관리자 역할
INSERT INTO roles (code, name, description) VALUES 
('SUPER_ADMIN', '슈퍼 관리자', '시스템 전체 관리 권한'),
('ADMIN', '관리자', '일반 관리 권한'),
('MANAGER', '운영자', '운영 관리 권한'),
('PARTNER_ADMIN', '파트너 관리자', '파트너 관련 관리 권한');

-- =====================================================================
-- 기본 권한 생성
-- =====================================================================

INSERT INTO permissions (code, name, description) VALUES 
-- 사용자 관리
('user.create', '사용자 생성', '새 사용자 계정 생성'),
('user.read', '사용자 조회', '사용자 정보 조회'),
('user.update', '사용자 수정', '사용자 정보 수정'),
('user.delete', '사용자 삭제', '사용자 계정 삭제'),

-- 파트너 관리
('partner.create', '파트너 생성', '새 파트너 생성'),
('partner.read', '파트너 조회', '파트너 정보 조회'),
('partner.update', '파트너 수정', '파트너 정보 수정'),
('partner.delete', '파트너 삭제', '파트너 삭제'),

-- 카메라 관리
('camera.create', '카메라 생성', '새 카메라 등록'),
('camera.read', '카메라 조회', '카메라 정보 조회'),
('camera.update', '카메라 수정', '카메라 설정 수정'),
('camera.delete', '카메라 삭제', '카메라 삭제'),

-- 시스템 관리
('system.config', '시스템 설정', '시스템 설정 변경'),
('system.monitor', '시스템 모니터링', '시스템 상태 모니터링'),
('system.logs', '로그 조회', '시스템 로그 조회'),

-- 관리자 관리
('admin.create', '관리자 생성', '새 관리자 계정 생성'),
('admin.read', '관리자 조회', '관리자 정보 조회'),
('admin.update', '관리자 수정', '관리자 정보 수정'),
('admin.delete', '관리자 삭제', '관리자 계정 삭제');

-- =====================================================================
-- 역할-권한 매핑
-- =====================================================================

-- 슈퍼 관리자: 모든 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'SUPER_ADMIN';

-- 관리자: 사용자, 파트너, 카메라 관리 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'ADMIN' 
AND p.code IN (
    'user.create', 'user.read', 'user.update', 'user.delete',
    'partner.create', 'partner.read', 'partner.update', 'partner.delete',
    'camera.create', 'camera.read', 'camera.update', 'camera.delete',
    'system.monitor', 'system.logs'
);

-- 운영자: 조회 및 제한적 수정 권한
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'MANAGER' 
AND p.code IN (
    'user.read', 'user.update',
    'partner.read', 'partner.update',
    'camera.read', 'camera.update',
    'system.monitor', 'system.logs'
);

-- 파트너 관리자: 파트너 관련 권한만
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'PARTNER_ADMIN' 
AND p.code IN (
    'partner.read', 'partner.update',
    'camera.read', 'camera.update'
);

-- =====================================================================
-- 관리자-역할 매핑
-- =====================================================================

-- 슈퍼 관리자 계정에 SUPER_ADMIN 역할 할당
INSERT INTO admin_roles (admin_id, role_id)
SELECT a.id, r.id
FROM admins a, roles r
WHERE a.email = 'admin@aisportstv.co.kr' AND r.code = 'SUPER_ADMIN';

-- 일반 관리자 계정에 ADMIN 역할 할당
INSERT INTO admin_roles (admin_id, role_id)
SELECT a.id, r.id
FROM admins a, roles r
WHERE a.email = 'manager@aisportstv.co.kr' AND r.code = 'ADMIN';

-- 파트너 관리자 계정에 PARTNER_ADMIN 역할 할당
INSERT INTO admin_roles (admin_id, role_id)
SELECT a.id, r.id
FROM admins a, roles r
WHERE a.email = 'partner@aisportstv.co.kr' AND r.code = 'PARTNER_ADMIN';

-- =====================================================================
-- 확인 쿼리
-- =====================================================================

-- 생성된 관리자 확인
SELECT 
    id,
    email,
    display_name,
    status,
    is_super_admin,
    created_at
FROM admins 
WHERE deleted_at IS NULL
ORDER BY created_at;

-- 관리자별 역할 확인
SELECT 
    a.email,
    a.display_name,
    r.code as role_code,
    r.name as role_name
FROM admins a
JOIN admin_roles ar ON a.id = ar.admin_id
JOIN roles r ON ar.role_id = r.id
WHERE a.deleted_at IS NULL
ORDER BY a.email, r.code;
